const { openCargo, finishCargo } = require('./add-cargo.cjs');
// Stop at review, allowing only local static assets and quote previews.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { mkdirSync } = require('node:fs');
const { addCargo } = require('./add-cargo.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
const origin = new URL(ORIGIN);
assert(['localhost', '127.0.0.1'].includes(origin.hostname));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function verify(browser, viewport) {
  const ctx = await browser.newContext({
    viewport,
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  ctx.setDefaultTimeout(5500);
  const errors = [];
  await ctx.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin.origin) return route.abort();
    if (url.pathname !== '/api/preview' && (url.pathname.startsWith('/api/') || request.method() !== 'GET')) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  let page;
  const reopen = async () => {
    if (page) await page.close();
    page = await ctx.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(origin.href);
    await page.evaluate(() => document.fonts.ready);
  };
  const el = (selector) => page.locator(selector).filter({ visible: true }).first();
  const act = (command) => el('[data-act="' + command + '"]').tap();
  const answer = (value) => el('[data-value="' + value + '"]').tap();
  const press = (name) => page.getByRole('button', { name, exact: true }).tap();
  const task = (value) => el('#reviewQuestions [data-value="' + value + '"]');
  const picker = () => page.locator('#choiceSheet');
  const inventory = () => page.locator('#quoteTools[open]');
  const shot = async (step) => {
    await page.waitForTimeout(260);
    if (SHOTS)
      await page.screenshot({
        path: join(SHOTS, 'continuity-' + viewport.width + '-' + step + '.png'),
        scale: 'css',
      });
  };
  const earlier = (id) => el('[data-chat-reply="' + id + '"] [data-chat-edit]');
  try {
    await reopen();
    await answer('11~20평');
    await answer('포장이사');
    for (const step of ['deferDate', 'deferOrigin', 'pending']) await act(step);
    await openCargo(page);
    await addCargo(page, '냉장고');
    await finishCargo(page);
    await press('큰 짐은 이게 전부예요');
    await press('있지만 수량은 몰라요');
    await el('#reviewQuestions summary').tap();
    await task('item0').scrollIntoViewIfNeeded();
    await shot('questions');
    await task('item0').tap();
    await picker().getByRole('button', { name: '양문형냉장고', exact: true }).tap();
    await picker().getByRole('button', { name: '4도어', exact: true }).tap();
    await press('적용');
    await el('[data-tool=confirmItems]').tap();
    await inventory().waitFor({ state: 'hidden' });
    await task('looseBoxes').tap();
    const boxes = inventory().getByRole('textbox', { name: '잔짐 예상 박스 수' });
    await boxes.fill('4');
    await el('[data-tool=confirmItems]').tap();
    await inventory().waitFor({ state: 'hidden' });
    const review = page.locator('.review-answers');
    assert.match(await review.innerText(), /4도어/);
    assert.match(await review.innerText(), /약 4박스/);
    assert.equal(await task('item0').count(), 0);
    assert.equal(await task('looseBoxes').count(), 0);
    assert(await el('#reviewQuestions details[open]').isVisible());
    // Read the last answer with the top of the estimate still in view.
    const reply = earlier('looseItemStatus');
    await reply.evaluate((button) => button.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot('scrolled');
    const top = (await reply.boundingBox()).y;
    await reply.tap();
    assert.equal(await boxes.inputValue(), '4');
    await boxes.fill('9');
    await shot('edited');
    await page.goBack();
    await inventory().waitFor({ state: 'hidden' });
    await shot('cancelled');
    assert(Math.abs(top - (await reply.boundingBox()).y) <= 2, 'cancel changed the reading position');
    assert(await reply.evaluate((button) => button === document.activeElement));
    assert.match(await review.innerText(), /약 4박스/);
    await reply.tap();
    await boxes.fill('7');
    await el('[data-tool=confirmItems]').tap();
    await inventory().waitFor({ state: 'hidden' });
    await shot('saved');
    assert(Math.abs(top - (await reply.boundingBox()).y) <= 2, 'apply changed the reading position');
    assert.match(await review.innerText(), /약 7박스/);
    // Starting a separate quote archives the completed one. Do not seed storage.
    await act('newEstimate');
    await act('blankEstimate');
    await el('.truck').tap();
    // A partially typed street has not been submitted as a route. Switching
    // to an older estimate must nevertheless leave a way back on this device.
    const pending = '예시시 출발로 178';
    await page.locator('#chatStreet').fill(pending);
    await reopen();
    await el('[data-tool=savedLibrary]').tap();
    const saved = () => page.locator('.saved-item');
    await saved().filter({ hasText: '포장이사' }).getByRole('button', { name: '불러오기' }).tap();
    await page
      .locator('.review-answers')
      .getByText(/약 7박스/)
      .first()
      .waitFor();
    await reopen();
    await el('[data-tool=savedLibrary]').tap();
    const unfinished = saved().filter({ hasText: pending });
    await unfinished.waitFor();
    await shot('library');
    await unfinished.getByRole('button', { name: '불러오기' }).tap();
    assert.equal(await page.locator('#chatStreet').inputValue(), pending);
    await shot('resumed');
    await page.locator('#chatStreet').clear();
    await el('.dock-open').tap();
    await el('[data-help="미정"]').tap();
    await act('deferOrigin');
    await act('pending');
    await el('[data-chat-question=cargo]').waitFor();
    await earlier('scope').tap();
    assert.match(await page.locator('[data-chat-reply=scope]').innerText(), /집 안 운반.*인원 미정/);
    await el('[data-act=vanOption][data-value=vehicle]').tap();
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    await el('[data-chat-question=cargo]').waitFor();
    await earlier('address1').tap();
    const street = page.locator('dialog[open] [placeholder^="동네"]');
    await street.fill('합성로 12');
    await press('주소 저장');
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    await el('[data-chat-question=cargo]').waitFor();
    assert.match(await page.locator('[data-chat-reply=address1]').innerText(), /합성로 12/);
    await shot('helper-change');
    assert.deepEqual(errors, []);
    console.log(
      viewport.width,
      'review follow-up, cargo save/cancel, reading position and undecided helpers passed',
    );
  } catch (error) {
    await shot('failure');
    throw error;
  } finally {
    await ctx.close();
  }
}

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const viewport of [
      { width: 320, height: 480 },
      { width: 390, height: 800 },
    ])
      await verify(browser, viewport);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
