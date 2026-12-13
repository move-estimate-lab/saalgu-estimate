const { openCargo } = require('./add-cargo.cjs');
// Synthetic estimates only. Never open a real consultation, booking or payment.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { addCargo } = require('./add-cargo.cjs');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
const { chooseDate } = require('./calendar-field.cjs');
const { PW, CHROME, WK, ORIGIN, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function verify(browser, width, height, reduced) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.url().endsWith('/api/preview') && !response.ok())
      errors.push('preview ' + response.status());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    // Exercise manual recovery when both postcode providers and the public directory are unavailable.
    if (url.origin !== ORIGIN || ['/api/address-search', '/api/buildings'].includes(url.pathname)) return route.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const tap = (selector) =>
    page
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const sheet = page.locator('[data-estimate-sheet][open]');
  const tools = page.locator('#quoteTools[open]');
  const capture = async (label) => {
    if (SHOTS)
      await page.screenshot({ path: join(SHOTS, 'feedback-' + width + '-' + label + '.png'), scale: 'css' });
  };
  const selectPack = async () => {
    await page.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
  };
  const back = async (dialog) => {
    await page.goBack();
    await dialog.waitFor({ state: 'hidden' });
  };
  const date = (days) =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(
      new Date(Date.now() + days * 86400000),
    );
  const bounds = async (element) => {
    const rect = await element.boundingBox();
    return [rect.x, rect.y, rect.width, rect.height].map(Math.round);
  };
  try {
    await selectPack();
    await act('addStorage');
    await act('storeToday');
    await chooseDate(page, page.locator('main [data-field=pickupDate]'), date(11));
    await tap('[data-chat-question=pickupTime] [data-act=skipTripText]');
    await tap('[data-chat-question=deliveryTime] [data-act=skipTripText]');
    const street = page.locator('#chatStreet');
    await street.fill('서울 마포구');
    await tap('[data-chat-reply=storeDate] button');
    await sheet.locator('[data-value=moveDate]').tap();
    await tools.getByRole('heading', { name: '짐 맡기는 날' }).waitFor();
    await page.waitForTimeout(250);
    const first = tools.locator('[data-tool=day]:enabled').first();
    const grid = await bounds(first);
    await first.tap();
    await tools.locator('[data-tool=toggleDayRates]').tap();
    await capture('dates');
    if (height >= 800) assert.deepEqual(await bounds(first), grid, 'day grid jumped');
    if (date(11).slice(0, 7) === date(0).slice(0, 7)) {
      assert(await tools.locator('[data-value="' + date(11) + '"]').isEnabled());
      assert(await tools.getByRole('button', { name: '다음 달' }).isDisabled());
    }
    await back(tools);
    await back(sheet);
    if (await page.locator('[data-chat-edit]:focus').count()) {
      assert.equal(await street.inputValue(), '서울 마포구');
      await tapCurrentQuestion(page);
    }
    await page.waitForFunction(() => document.activeElement.id === 'chatStreet');
    assert.equal(await street.inputValue(), '서울 마포구');
    await act('openAddressSearch');
    const lookup = page.locator('#postalLookup');
    await lookup.getByRole('button', { name: '직접 입력', exact: true }).waitFor();
    await capture('lookup');
    await lookup.getByRole('button', { name: '직접 입력', exact: true }).tap();
    await page.waitForFunction(() => document.activeElement.id === 'chatStreet');
    assert.equal(await street.inputValue(), '서울 마포구');
    await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('201호');
    await page.getByRole('button', { name: '상세주소 보내기', exact: true }).tap();
    const floor = page.locator('#floorValue');
    await floor.fill('0');
    await floor.press('Enter');
    await floor.locator('xpath=ancestor::*[@data-floor-editor]').getByRole('alert').waitFor();
    assert.equal(await floor.getAttribute('aria-invalid'), 'true');
    assert.equal(await page.locator('.quote-retry').count(), 0);
    await capture('floor');
    await floor.fill('2');
    await floor.press('Enter');
    await act('stairsOnly');
    await act('skipStopNote');
    await tap('[data-chat-reply=address0] button');
    const editLookup = sheet.locator('dialog[open]');
    await sheet.locator('.address-search-trigger').tap();
    await editLookup.getByRole('button', { name: '직접 입력', exact: true }).tap();
    await page.waitForFunction(() => document.activeElement.name === 'street');
    assert.equal(await sheet.locator('[name=street]').inputValue(), '서울 마포구');
    await back(sheet);
    await act('pending');
    await openCargo(page);
    await addCargo(page, '책상');
    const row = page.locator('.item-row').first();
    const price = page.locator('.inventory-total p b');
    const input = row.locator('.item-count');
    const plus = row.locator('[data-tool=plus]');
    await input.waitFor();
    assert.equal(await input.inputValue(), '1');
    await page.waitForTimeout(250);
    const before = await price.innerText();
    const position = await bounds(plus);
    const dock = page.locator('.inventory-total');
    const bar = await bounds(dock);
    await plus.tap();
    await page.waitForFunction(
      (value) => document.querySelector('.inventory-total p b')?.innerText !== value,
      before,
    );
    assert.equal(await input.inputValue(), '2');
    assert.equal(await page.locator('[data-item-icon=책상]').getAttribute('data-count'), '2');
    assert.equal(await row.evaluate((el) => el.getAnimations().length > 0), !reduced);
    await capture('quantity');
    assert.deepEqual(await bounds(plus), position);
    // Focus and typing are separate user actions, often a keyboard animation apart.
    await input.tap();
    await page.waitForTimeout(250);
    assert.deepEqual(await bounds(plus), position, 'visible quantity moved when focused');
    assert.deepEqual(await bounds(dock), bar, 'fee change resized the dock');
    await input.fill('0');
    await row.getByRole('alert').waitFor();
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    assert.equal(await price.innerText(), '—', 'stale total during invalid input');
    assert.deepEqual(await bounds(plus), position, '수량 오류로 조절 버튼이 움직임');
    assert.deepEqual(await bounds(dock), bar, 'invalid count resized the dock');
    await capture('invalid');
    await plus.tap();
    assert.equal(await input.inputValue(), '1');
    assert.equal(await row.getByRole('alert').isVisible(), false);
    await price.waitFor();
    await row.locator('[data-tool=deleteItem]').tap();
    assert.equal(await page.locator('.item-row').count(), 0);
    assert.equal(await page.locator('[data-item-icon=책상]').getAttribute('data-count'), null);
    assert.deepEqual(errors, []);
    console.log('PASS', width, '날짜 범위, 주소 검색 대체, 입력 오류 복구, 수량·금액·동작 줄이기');
  } catch (error) {
    await capture('failed');
    console.error(width, errors, (await page.locator('body').innerText()).slice(-220));
    throw error;
  } finally {
    await page.close();
  }
}

(async () => {
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    await verify(browser, 390, 800, false);
    await verify(browser, 320, 568, true);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
