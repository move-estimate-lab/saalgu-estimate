const { openCargo, finishCargo } = require('./add-cargo.cjs');
// Cross the household / van boundary with a complete quote, then cross the
// same history boundary in both directions. No staff access, no intake.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { addCargo } = require('./add-cargo.cjs');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function run(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: true,
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== ORIGIN) return r.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const tap = (q) =>
    p
      .locator(q + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const value = (v) => tap('[data-value="' + v + '"]');
  const turn = (id) => p.locator('[data-chat-question=' + id + ']').waitFor();
  const enter = async (selector, v) => {
    const field = p.locator(selector);
    await field.fill(v);
    await field.press('Enter');
  };
  const shot = async (label) => {
    if (!SHOTS) return;
    await p.waitForTimeout(200);
    await p.screenshot({ path: join(SHOTS, 'switch-' + width + '-' + label + '.png'), scale: 'css' });
  };
  const summary = p.locator('.review-answers');
  const fromTop = async () => {
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await p.locator('[data-chat-history]').waitFor();
  };
  const size = async (selector) => {
    await fromTop();
    await tap('[data-chat-reply=size] button');
    await tap('dialog[open] ' + selector);
    await turn('scope');
    assert.equal(await p.locator('#chat-question').count(), 1);
  };
  const verifyKnown = async (expected) => {
    await summary.waitFor();
    const text = await summary.innerText();
    for (const item of [/201호/, /503호/, /책상/, expected]) assert.match(text, item);
    assert.equal(await summary.locator('[role=listitem]').filter({ hasText: '책상' }).count(), 1);
    assert.equal(await p.locator('header [data-act=back]').count(), 0);
    return text;
  };
  try {
    await p.goto(ORIGIN + '/?view=chat');
    await tap('.truck');
    await enter('#chatStreet', '서울 마포구 월드컵로 120');
    await enter('[data-unit-address]', '201호');
    await enter('#chatStreet', '서울 강서구 마곡로 12');
    await enter('[data-unit-address]', '503호');
    await value('vehicle');
    await openCargo(p);
    await addCargo(p, '책상');
    await finishCargo(p);
    await tap('.date-undecided');
    await enter('#pickupTime', '오전 9시');
    await value('yes');
    await verifyKnown(/차량만|차량 운송/);
    await shot('van');
    await size('[data-value="21~45평"]');
    await p.goBack();
    await verifyKnown(/차량만|차량 운송/);
    await p.goForward();
    await turn('scope');
    await p.reload();
    await turn('scope');
    assert.match(await p.locator('[data-chat-reply=size]').innerText(), /21~45평/);
    await value('포장이사');
    for (const index of [0, 1]) {
      await turn('floor' + index);
      assert.equal(await p.locator('#floorValue').inputValue(), index ? '5' : '2');
      await shot('floor' + index);
      await act('showCarry');
      await act(index ? 'stairsOnly' : 'liftRide');
      await act('skipStopNote');
    }
    await turn('cargo');
    assert.match(await p.locator('[data-chat-question=cargo]').innerText(), /책상 1개/);
    await act('confirmChatItems');
    await p.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();
    await enter('[aria-label="잔짐 예상 박스 수"]', '4');
    const packed = await verifyKnown(/21~45평 · 포장이사/);
    assert.match(packed, /잔짐 · 약 4박스/);
    assert.doesNotMatch(packed, /트럭 동승/);
    await shot('packing');
    await size('.truck');
    await shot('route');
    for (const unit of ['201호', '503호'])
      assert.equal((await p.locator('main').innerText()).split(unit).length, 2);
    await value('vehicle');
    await turn('cargo');
    assert.match(await p.locator('[data-chat-question=cargo]').innerText(), /책상 1개/);
    await act('cargoDone');
    const previousVan = await verifyKnown(/차량만|차량 운송/);
    assert.match(previousVan, /오전 9시/);
    assert.match(previousVan, /동승 · 희망/);
    assert.doesNotMatch(previousVan, /잔짐 ·|엘리베이터 이용/);
    await p.goBack();
    await turn('cargo');
    await p.goBack();
    await turn('scope');
    await p.goBack();
    await verifyKnown(/21~45평 · 포장이사/);
    await tapCurrentQuestion(p);
    assert.match(await summary.innerText(), /약 4박스/);
    await p.goForward();
    await turn('scope');
    await p.goForward();
    await turn('cargo');
    await p.goForward();
    await verifyKnown(/차량만|차량 운송/);
    await act('newEstimate');
    await act('copyEstimate');
    await tap('dialog[open] [data-value=crew]');
    await p.locator('dialog[open]').waitFor({ state: 'hidden' });
    const revised = await verifyKnown(/집 안 운반/);
    assert.match(revised, /엘리베이터 이용/);
    assert.match(revised, /계단 이용/);
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      width,
      'van, both floors, packing, quantity, van with retained answers, browser history and crew',
    );
  } catch (e) {
    console.error(width, (await p.locator('main').innerText()).slice(-385), errors);
    await shot('failed');
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const [width, height] of [
      [390, 800],
      [320, 480],
      [1280, 900],
    ])
      await run(browser, width, height);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
