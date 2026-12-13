// Validate request lifetimes through the manual-address sheet and the inventory footer.
const assert = require('node:assert/strict');
const { addFromList } = require('./add-cargo.cjs');
const { join } = require('node:path');
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 780 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.setDefaultTimeout(6000);
    const tap = (selector) =>
      page
        .locator(selector + ':visible')
        .first()
        .tap();
    const url = new URL(ORIGIN);
    await page.goto(url.href);
    await tap('.truck');
    const input = page.locator('#chatStreet');
    const requests = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/buildings') requests.push(request.url());
    });
    await input.fill('역삼');
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('#buildingSuggestions, #buildingStatus').count(), 0);
    assert.deepEqual(requests, []);
    await input.clear();
    for (const selector of [
      '[data-act=deferOrigin]',
      '[data-act=pending]',
      '[data-value=vehicle]',
      '#app [data-tool=more]',
      '#quoteTools [data-tool=inventory]',
    ])
      await tap(selector);

    let attempts = 0;
    await page.route('**/api/preview', async (route) => {
      if (!route.request().postDataJSON().conditions.inventory?.length) return route.continue();
      if (++attempts === 1) return route.fulfill({ status: 503 });
      return route.continue();
    });
    await addFromList(page, '상자');
    const footer = page.locator('.inventory-total');
    const bottom = async () =>
      footer.evaluate((element) =>
        [element, element.querySelector('[data-tool=confirmItems]')].map((node) =>
          Math.round(node.getBoundingClientRect().top),
        ),
      );
    const retry = footer.getByRole('button', { name: '예상액 다시 확인' });
    await retry.waitFor();
    const pending = await bottom();
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'inventory-retry.png'), scale: 'css' });
    await retry.tap();
    await retry.waitFor({ state: 'hidden' });
    await page.waitForLoadState('networkidle');
    assert.equal(attempts, 2);
    assert.deepEqual(await bottom(), pending, '재시도 뒤 합계나 하단 버튼 위치가 달라짐');
    assert.equal(await footer.getByRole('button', { name: '예상액 다시 확인' }).count(), 0);
    const count = page.locator('#quoteTools .item-count');
    await count.fill('200');
    const issue = page.locator('#quoteTools .item-row [role=alert]');
    await issue.waitFor();
    assert.equal(await count.getAttribute('aria-invalid'), 'true');
    assert.equal(await issue.getAttribute('id'), await count.getAttribute('aria-describedby'));
    assert(!(await footer.locator('[data-quote-spinner]').isVisible()));
    assert.doesNotMatch(await footer.innerText(), /만 원/);
    assert.deepEqual(await bottom(), pending, '수량 오류로 합계나 하단 버튼 위치가 달라짐');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, 'inventory-count-issue.png'), scale: 'css' });
    await count.fill('1.5');
    assert(await count.evaluate((input) => input.validity.stepMismatch));
    assert(await issue.isVisible());
    await count.fill('2');
    await issue.waitFor({ state: 'hidden' });
    assert.equal(await count.getAttribute('aria-invalid'), null);
    assert.deepEqual(await bottom(), pending);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
