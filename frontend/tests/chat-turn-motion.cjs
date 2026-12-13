// Check what moves on screen. A fast response must not need an extra
// confirmation, scroll, or wait for a disabled control to become available.
const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { settledPosition } = require('./support/settled-position.cjs');
const { addCargo } = require('./add-cargo.cjs');

async function follow(page, action) {
  await page.evaluate(() => {
    const sample = () => {
      const prompt = document.querySelector('[data-chat-question],[data-chat-review]');
      if (!prompt || document.querySelector('dialog[open]')) return;
      const head = document.querySelector('header');
      const answer = document.querySelector('[data-chat-live] > ol > li > div');
      const save = prompt.querySelector('[title="이 기기에 저장"]');
      window.framesDuringTurn.push({
        id: prompt.dataset.chatQuestion || 'review',
        scroll: scrollY,
        top: prompt.getBoundingClientRect().top,
        header: head.getBoundingClientRect().top,
        save: save?.getBoundingClientRect().top,
        jump: !!document.querySelector('[data-chat-history]'),
        promptOpacity: Number(getComputedStyle(prompt).opacity),
        answerOpacity: answer ? Number(getComputedStyle(answer).opacity) : 1,
      });
    };
    window.framesDuringTurn = [];
    function frame() {
      sample();
      window.followFrame = requestAnimationFrame(frame);
    }
    frame();
  });
  await action();
  const turn = page.locator('[data-chat-question],[data-chat-review]');
  await settledPosition(turn);
  // A question which fits without scrolling also gets a new bubble.
  await turn.evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations().map((a) => a.finished));
    await new Promise(requestAnimationFrame);
  });
  const frames = await page.evaluate(() => {
    cancelAnimationFrame(window.followFrame);
    return window.framesDuringTurn;
  });
  const last = frames.at(-1);
  const active = frames.filter((frame) => frame.id === last.id);
  assert(active.length > 1, 'no new frames');
  assert(
    active.every((f) => Math.abs(f.header - last.header) <= 1 && !f.jump),
    'header or jump action moved',
  );
  assert.equal(last.promptOpacity, 1);
  assert.equal(last.answerOpacity, 1);
  return active;
}

async function conversation({ page, tap, act }, reduced) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const service = await follow(page, () => tap('[data-value="11~20평"]'));
  assert.equal(service.at(-1).id, 'scope');
  assert.equal(
    service.some((f) => f.promptOpacity < 1 && f.answerOpacity < 1),
    !reduced,
  );
  await tap('[data-value=포장이사]');
  await act('deferDate');
  await settledPosition(page.locator('#chatStreet'));
  const next = await follow(page, () => act('deferOrigin'));
  assert.equal(next.at(-1).id, 'address1');
  assert.equal(await page.locator('[data-chat-reply=address0]').count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'chat-question');
  assert(
    next.every((f, index) => !index || f.scroll >= next[index - 1].scroll),
    'scroll reversed',
  );
  const first = next[0],
    last = next.at(-1);
  assert.equal(
    next.some((f) => f.scroll > first.scroll && f.scroll < last.scroll),
    !reduced,
  );
  for (const target of ['#chatStreet', '.address-search-trigger', '.pending-link']) {
    assert(
      await page.locator('[data-chat-question] ' + target).evaluate((control) => {
        const rect = control.getBoundingClientRect();
        return control.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.bottom - 2));
      }),
      target + ' under the dock',
    );
  }
}

async function fromInventory({ page, tap, act, openCargo, finishCargo }) {
  await tap('[data-value="11~20평"]');
  await tap('[data-value=일반이사]');
  await act('deferDate');
  await act('deferOrigin');
  await act('pending');
  await openCargo();
  await addCargo(page, '책상');
  const review = await follow(page, finishCargo);
  assert.equal(review.at(-1).id, 'review');
  assert(
    review.every((f) => Math.abs(f.top - review[0].top) <= 1),
    'second scroll after sheet closed',
  );
  assert(review.every((frame) => Math.abs(frame.save - review[0].save) <= 1), 'save moved under the pointer');
  const save = page.getByRole('button', { name: '이 기기에 저장', exact: true });
  const at = await save.boundingBox();
  await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
  await page.locator('.review-answers [data-tool=savedLibrary]').waitFor();
  assert.equal(await page.locator('dialog[open]').count(), 0);
}

(async () => {
  await exercise('turn', (context) => conversation(context, false));
  await exercise('reduced', (context) => conversation(context, true));
  await exercise('handoff', fromInventory);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
