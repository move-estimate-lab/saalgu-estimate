const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
const { addCargo } = require('./add-cargo.cjs');

async function readBack(page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: '견적서 보기', exact: true }).waitFor();
}

async function jumpToPrice(page, reducedMotion) {
  await page.emulateMedia({ reducedMotion });
  await readBack(page);
  await page.evaluate(() => {
    // Sample the visible page rather than the implementation's timing or easing.
    const samples = (window.readingSamples = []);
    const action = document.querySelector('[data-chat-history]');
    function measure() {
      samples.push(scrollY);
      if (action.isConnected) requestAnimationFrame(measure);
    }
    action.addEventListener('click', measure, { capture: true, once: true });
  });
  await tapCurrentQuestion(page);
  const { samples, focus, visible } = await page.evaluate(() => {
    const price = document.querySelector('#reviewPrice').getBoundingClientRect();
    return {
      samples: window.readingSamples,
      focus: document.activeElement === document.querySelector('[data-chat-review]'),
      visible:
        price.top >= document.querySelector('header').getBoundingClientRect().bottom &&
        price.bottom <= innerHeight &&
        document
          .querySelector('#reviewPrice')
          .contains(document.elementFromPoint(price.x + price.width / 2, price.y + price.height / 2)),
    };
  });
  assert(focus && visible);
  assert(
    samples.every((position, index) => !index || position >= samples[index - 1]),
    'scroll reversed',
  );
  const end = await page.evaluate(() => scrollY);
  assert(end > 0);
  assert.equal(
    samples.some((y) => y > 0 && y < end),
    reducedMotion === 'no-preference',
  );
}

exercise('reading', async ({ page, tap, act, openCargo, finishCargo, reopen, shot }) => {
  await tap('.truck');
  await act('deferOrigin');
  await act('pending');
  await tap('[data-act=vanOption][data-value=vehicle]');
  await openCargo();
  await addCargo(page, '책상');
  const original = '책상 다리는 분리해 둘게요.\n부속은 한 봉투에 담아둘게요.';
  const field = page.getByRole('textbox', { name: '짐 메모', exact: true });
  const footer = page.locator('.inventory-total');
  const before = await footer.boundingBox();
  const box = await field.boundingBox();
  assert(box.y + box.height <= before.y, 'first memo clipped by the price');
  await field.fill(original);
  assert.equal((await footer.boundingBox()).y, before.y);
  await shot('list');
  await finishCargo();
  await act('continueTrip');
  await act('skipTripText');
  await tap('[data-chat-question=ride] [data-value=no]');
  await page.locator('#reviewPrice').waitFor();
  await jumpToPrice(page, 'no-preference');
  await jumpToPrice(page, 'reduce');

  const row = page.locator('[data-act=editCargoNote]');
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const y = (await row.boundingBox()).y;
  const edit = page.getByRole('dialog', { name: '짐 메모', exact: true });
  await row.tap();
  await field.fill('취소');
  await page.goBack();
  await edit.waitFor({ state: 'hidden' });
  assert(await row.evaluate((el) => el === document.activeElement));
  assert(Math.abs((await row.boundingBox()).y - y) < 2);
  await row.tap();
  assert.equal(await field.inputValue(), original);
  const revised = '부속은 서랍에 넣어둘게요.\n상판은 따로 포장했어요.';
  await field.fill(revised);
  await shot('edit');
  await edit.getByRole('button', { name: '저장', exact: true }).tap();
  await edit.waitFor({ state: 'hidden' });
  assert((await row.textContent()).includes(revised));
  assert(Math.abs((await row.boundingBox()).y - y) < 2);

  const restored = await reopen();
  await restored.getByRole('button', { name: '견적 다시 보기' }).tap();
  await tap('.review-answers [data-tool=inventory]');
  const list = restored.getByRole('textbox', { name: '짐 메모', exact: true });
  assert.equal(await list.inputValue(), revised);
  await finishCargo();
  await tap('[data-act=editCargoNote]');
  await list.fill('');
  await restored.getByRole('dialog').getByRole('button', { name: '저장', exact: true }).tap();
  await restored.locator('dialog[open]').waitFor({ state: 'hidden' });
  assert.equal(await restored.locator('[data-act=editCargoNote]').count(), 0);
  assert(
    await restored
      .locator('.review-answers [data-tool=inventory]')
      .evaluate((el) => el === document.activeElement),
  );
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
