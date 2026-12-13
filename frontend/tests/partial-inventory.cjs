// A missing kind is one answer. A compatible SKU keeps the known capacity and quantity.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { ORIGIN, PW, CHROME, WK, SHOTS } = process.env;
const { openCargo, finishCargo } = require('./add-cargo.cjs');
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function run(browser, viewport, kind) {
  const name = 'washer-' + viewport.width;
  const page = await browser.newPage({
    viewport,
    isMobile: viewport.width < 768,
    hasTouch: true,
    timezoneId: 'Asia/Seoul',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    const target = new URL(route.request().url());
    if (target.origin !== ORIGIN) return route.abort();
    if (target.pathname.startsWith('/api/') && target.pathname !== '/api/preview') {
      errors.push(target.pathname);
      return route.abort();
    }
    return route.continue();
  });
  page.setDefaultTimeout(5100);
  const tap = (sel) =>
    page
      .locator(sel + ':visible')
      .first()
      .tap();
  const action = (key) => tap('[data-act=' + key + ']');
  const enter = async (sel, value) => {
    const input = page.locator(sel + ':visible').first();
    await input.fill(value);
    await input.press('Enter');
  };
  const shot = async (stage) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.waitForTimeout(255);
    await page.screenshot({ path: SHOTS + '/' + name + '-' + stage + '.png', scale: 'css' });
  };
  const sheet = page.locator('#choiceSheet');
  const answer = (label) => sheet.getByRole('button', { name: label, exact: true }).tap();
  const checklist = page.locator('#reviewQuestions');
  const openChecks = async () => {
    const summary = checklist.locator('summary');
    await summary.waitFor();
    if (!(await summary.evaluate((el) => el.parentElement.open))) await summary.tap();
    assert.equal((await checklist.innerText()).split('상담에서 확인할 내용').length - 1, 1);
  };
  const question = checklist.getByRole('button', { name: /세탁기 종류/ });
  const panel = page.locator('#quoteTools');
  const summary = page.locator('.review-answers');
  try {
    await page.goto(ORIGIN);
    for (const value of ['11~20평', '포장이사']) await tap('[data-value="' + value + '"]');
    await tap('#dateValue');
    await tap('[data-tool=day]:enabled');
    await tap('[data-tool=applyDay]');
    for (const [street, unit] of [
      ['서울 마포구 월드컵로 120', '201호'],
      ['서울 서대문구 연희로 48', '303호'],
    ]) {
      await enter('#chatStreet', street);
      await enter('[data-unit-address]', unit);
      await action('showCarry');
      await action('liftRide');
      await action('skipStopNote');
    }
    await openCargo(page);
    await tap('[data-item-icon=세탁기]');
    await answer('규격만 입력');
    await answer('8kg');
    await sheet.locator('[data-delta="1"]').tap();
    await answer('담기');
    await sheet.waitFor({ state: 'hidden' });
    await finishCargo(page);
    for (const name of ['큰 짐은 이게 전부예요', '없어요'])
      await page.getByRole('button', { name, exact: true }).tap();
    // A hidden button in the full list has the same edit command. Returning
    // from the item panel must return to the actual visible shortcut.
    const shortcut = checklist.locator('[data-check-shortcut]');
    await shortcut.waitFor();
    await page.waitForTimeout(320);
    const point = await shortcut.boundingBox();
    await shortcut.tap();
    await answer(kind);
    await sheet.waitFor({ state: 'hidden' });
    await page.goBack();
    await panel.waitFor({ state: 'hidden' });
    await page.waitForTimeout(260);
    assert(await shortcut.evaluate(el => document.activeElement === el), 'lost inventory shortcut');
    assert(Math.abs((await shortcut.boundingBox()).y - point.y) <= 2, 'inventory cancel shifted the quote');
    await openChecks();
    await question.waitFor();
    assert.match(await question.innerText(), /8kg/);
    assert.doesNotMatch(await checklist.innerText(), /세탁기 규격|용량.*확인해/);
    await shot('one-answer');
    await question.tap();
    await sheet.waitFor();
    assert.match(await sheet.locator('h2').innerText(), /종류.*8kg/);
    await shot('choose-kind');
    const heading = sheet.locator('h2');
    const original = await heading.boundingBox();
    await answer('콤보세탁기');
    assert.match(await sheet.innerText(), /8kg 규격이 없어요/);
    await shot('incompatible');
    assert(Math.abs((await heading.boundingBox()).y - original.y) < 1);
    await sheet.locator('[data-choice-back]').tap();
    assert(Math.abs((await heading.boundingBox()).y - original.y) < 1);
    await answer(kind);
    await sheet.waitFor({ state: 'hidden' });
    const target = panel.locator('.item-row');
    assert.match(await target.locator('saalgu-select button').innerText(), /8kg/);
    assert.equal(await target.locator('input[type=number]').inputValue(), '2');
    await page.goBack();
    await panel.waitFor({ state: 'hidden' });
    await openChecks();
    await question.tap();
    await answer(kind);
    await sheet.waitFor({ state: 'hidden' });
    await finishCargo(page);
    await openChecks();
    assert.equal(await question.count(), 0);
    assert.match(await checklist.locator('summary').innerText(), /상담에서 확인할 내용/);
    await shot('experts');
    const verify = async () => {
      await summary.waitFor();
      const copy = (await summary.innerText()).replace(/\s+/g, '');
      assert(copy.includes(kind + '8kg2개'), copy);
      assert(copy.includes('201호') && copy.includes('303호'));
    };
    await verify();
    // A second edit of a fully specified appliance should be just as short.
    await summary.locator('[data-tool=inventory]').tap();
    const field = target.locator('saalgu-select button');
    await field.tap();
    const other = kind === '통돌이세탁기' ? '드럼세탁기' : '통돌이세탁기';
    await answer(other);
    await sheet.waitFor({ state: 'hidden' });
    assert.match(await field.innerText(), /8kg/);
    assert.match(await field.innerText(), new RegExp(other.replace('세탁기', '')));
    await field.tap();
    await answer('규격 변경');
    await answer('10kg');
    await answer('적용');
    await sheet.waitFor({ state: 'hidden' });
    assert.match(await field.innerText(), /10kg/);
    assert.match(await field.innerText(), new RegExp(other.replace('세탁기', '')));
    assert.equal(await target.locator('input[type=number]').inputValue(), '2');
    await page.goBack();
    await panel.waitFor({ state: 'hidden' });
    await verify();
    await page.reload();
    await verify();
    await openChecks();
    assert.deepEqual(errors, []);
    console.log(
      name,
      kind,
      'keeps two 8kg units after cancellation, correction and reload. No duplicate heading.',
    );
  } catch (error) {
    await shot('failure');
    throw error;
  } finally {
    await page.context().close();
  }
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const [width, height, kind] of [
      [390, 800, '드럼세탁기'],
      [320, 480, '통돌이세탁기'],
      [1280, 900, '드럼세탁기'],
    ])
      await run(browser, { width, height }, kind);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
