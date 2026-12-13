// Check floor modes and live pricing without sending a consultation or a booking.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { continueCarryDetails } = require('./carry-steps.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
const base = new URL(ORIGIN);
assert(['127.0.0.1', 'localhost'].includes(base.hostname));

async function run(browser, view, width, height, van = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 700,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    locale: 'ko-KR',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    if (url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return route.abort();
    }
    if (/"f[01]"\s*:\s*"지하(?: 0| 1000)?"/.test(route.request().postData() || ''))
      errors.push('incomplete basement floor sent for pricing');
    return route.continue();
  });
  const tap = (selector) =>
    page
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const card = page.locator('#floor');
  const field = card.locator('input');
  const price = page.locator('.quote-dock .dock-amount');
  const shot = async (label) => {
    if (SHOTS)
      await page.screenshot({
        path: join(SHOTS, view + '-floor-' + width + '-' + label + '.png'),
        scale: 'css',
      });
  };
  const modes = card.getByRole('group', { name: '층수 구분' });
  const select = async (label) => {
    const button = modes.getByRole('button', { name: label, exact: true });
    await button.tap();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await modes.locator('[aria-pressed=true]').count(), 1);
  };
  const address = async (value) => {
    await page.locator('#chatStreet').fill(value);
    await act('sendChatStreet');

    const unit = page.locator('[data-unit-address]');
    await unit.fill('별관');
    if (van) return act('continueVanAddress');
    await page.getByRole('button', { name: '상세주소 보내기', exact: true }).tap();
    await field.waitFor();
  };
  const checkPrice = async () => {
    assert.match(await price.innerText(), /\d만 원/);
    const rect = await price.boundingBox();
    assert(
      rect && rect.y > 0 && rect.y + rect.height <= page.viewportSize().height + 1,
      JSON.stringify(rect),
    );
  };
  try {
    await page.goto(new URL('/', base).href);
    if (van) {
      await tap('.truck');
      await address('서울 마포구 월드컵로 120');
      await address('서울 강서구 마곡로 12');
      await tap('[data-value=crew]');
      await field.waitFor();
      await select('지하');
      await field.fill('3');
      await page
        .locator('.quote-dock')
        .getByText(/짐 미반영/)
        .waitFor();
      await checkPrice();
      await shot('van-basement');
      await field.clear();
      await checkPrice();
      await select('지상');
      await checkPrice();
      assert.deepEqual(errors, []);
      console.log('PASS', view, width, 'van floor price before adding cargo');
      return;
    }
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await act('deferDate');
    await address('서울 마포구 월드컵로 120');
    assert.equal(await field.getAttribute('inputmode'), 'numeric');
    await checkPrice();
    const before = (await field.boundingBox()).y;
    await select('지하');
    await checkPrice();
    assert(await field.evaluate((el) => el === document.activeElement));
    assert(Math.abs((await field.boundingBox()).y - before) < 2);
    await field.press('Enter');
    await card.locator('[role=alert]').waitFor();
    await checkPrice();
    await shot('incomplete');
    await field.fill('2');
    if (width < 700) {
      await page.setViewportSize({ width, height: width === 320 ? 240 : 270 });
      await page.waitForFunction(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        return (
          rect('.floor-choices').top >= rect('header').bottom - 1 &&
          rect('#floorValue').bottom <= rect('.quote-dock').top + 1 &&
          rect('.quote-dock').bottom <= innerHeight + 1
        );
      });
      await checkPrice();
      await shot('keyboard-room');
      await page.setViewportSize({ width, height });
    }
    await select('지상');
    assert.equal(await field.inputValue(), '2');
    await checkPrice();
    await select('지하');
    assert.equal(await field.inputValue(), '2');
    const levelY = (await field.boundingBox()).y;
    await card.getByRole('button', { name: '지하 2.5층으로 변경', exact: true }).tap();
    assert.equal(await field.inputValue(), '2.5');
    assert(Math.abs((await field.boundingBox()).y - levelY) < 2);
    await card.getByRole('button', { name: '지하 2층으로 변경', exact: true }).tap();
    await field.fill('B3');
    assert.equal(await field.inputValue(), '2');
    await field.clear();
    await checkPrice();
    await field.fill('0');
    await field.press('Enter');
    await card.locator('[role=alert]').waitFor();
    await checkPrice();
    await field.fill('2');
    await shot('below');
    await act('showCarry');
    const answer = (index) => page.locator('[data-chat-reply=floor' + index + ']');
    assert.match(await answer(0).innerText(), /지하\s*2층/);
    await act('stairsOnly');
    await continueCarryDetails(page);
    await address('서울 종로구 사직로 12');
    await select('반지하');
    assert(await field.isDisabled());
    assert.equal(await field.inputValue(), '반지하');
    await act('showCarry');
    assert.match(await answer(1).innerText(), /반지하/);
    await page.goBack();
    await field.waitFor();
    assert(await field.isDisabled());
    await select('지하');
    assert(await field.isEnabled());
    await field.fill('3');
    await select('지상');
    assert.equal(await field.inputValue(), '3');
    await act('skip');
    await page.locator('.quick-transport').waitFor();
    await page.goBack();
    await field.waitFor();
    assert(await field.isDisabled());
    await select('지상');
    assert.equal(await field.inputValue(), '');
    await select('지하');
    await field.fill('1');
    await checkPrice();
    await field.press('Enter');
    assert.match(await answer(1).innerText(), /지하\s*1층/);
    assert.match(await answer(0).innerText(), /지하\s*2층/);
    await page.goBack();
    await field.waitFor();
    await select('지상');
    await field.fill('2');
    await card.getByRole('button', { name: '2.5층으로 변경', exact: true }).tap();
    assert.equal(await field.inputValue(), '2.5');
    await shot('landing');
    await act('showCarry');
    assert.match(await answer(1).innerText(), /2\.5층/);
    assert.match(await answer(0).innerText(), /지하\s*2층/);
    const methods = page.locator('.quick-transport:visible');
    await methods.getByRole('button', { name: /사다리차.*기본 / }).waitFor();
    await methods.getByRole('button', { name: /계단.*상담 후 확인/ }).waitFor();
    await shot('landing-carry');
    await checkPrice();
    assert.deepEqual(errors, []);
    console.log('PASS', view, width, 'both floors, price, resize, validation, return');
  } catch (err) {
    await shot(van ? 'van-failed' : 'failed');
    console.error(view, width, (await page.locator('main').innerText()).slice(-180), errors);
    throw err;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const [width, height] of [
      [320, 480],
      [390, 800],
      [1280, 900],
    ]) {
      for (const van of [false, true]) await run(browser, 'chat', width, height, van);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
