// Hold the real browser's submit request at the network boundary. No test request is forwarded.
const assert = require('node:assert/strict');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

(async () => {
  const { priceEstimate } = await import('@move-estimate-lab/quote-domain');
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const detachedSuccess of [true, false]) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 800 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      let receive;
      // Install the receiver before clicking so the timing does not affect the assertions.
      const waitForRequest = () =>
        new Promise((resolve) => {
          receive = resolve;
        });
      await page.route('**/api/submit', (route) => receive(route));
      const element = (selector) => page.locator(selector + ':visible').first();
      const click = (selector) => element(selector).click();
      async function send() {
        const request = waitForRequest();
        await click('dialog [data-act=request]');
        return request;
      }
      const complete = async (route, success) => {
        const { id, record } = route.request().postDataJSON();
        if (!success) return route.fulfill({ status: 503, json: {} });
        return route.fulfill({
          json: { receipt: id.slice(0, 10), quote: priceEstimate(record), phone: record.phone },
        });
      };
      const contact = async (name) => {
        await element('dialog [data-person=name]').fill(name);
        await element('dialog [data-person=phone]').fill('01000000000');
        await element('dialog [data-required]').check();
      };
      await page.goto(ORIGIN);
      await click('[data-act=call]');
      await contact('이전 상담');
      const before = await send();
      const first = before.request().postDataJSON();
      await page.evaluate(() => history.back());
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      await click('.truck');
      await page.getByRole('heading', { name: '어디에서 출발하세요?' }).waitFor();
      const readDraft = () =>
        page.evaluate(() => ({
          size: JSON.parse(sessionStorage.getItem('progressDraft')).d.size,
          recent: localStorage.getItem('saalgu.recent.1'),
          step: document.querySelector('main').dataset.step,
        }));
      const newer = await readDraft();
      assert.match(newer.size, /용달/);
      await complete(before, detachedSuccess);
      const notice = await element('[data-prior-submission]').innerText();
      assert(detachedSuccess ? notice.includes(first.id.slice(0, 10)) : notice.includes('확인하지 못'));
      assert.equal(await page.locator('.receipt-id').count(), 0);
      assert.deepEqual(await readDraft(), newer);
      await click('[data-act=call]');
      await contact('새 상담');
      const failed = await send();
      const fresh = failed.request().postDataJSON();
      assert.notEqual(fresh.id, first.id);
      assert.notEqual(fresh.editKey, first.editKey);
      await complete(failed, false);
      await element('dialog .submission-error').waitFor();
      await page.reload();
      await element('dialog [data-act=request]').waitFor();
      const retried = await send();
      const retry = retried.request().postDataJSON();
      assert.equal(retry.id, fresh.id);
      assert.equal(retry.editKey, fresh.editKey);
      // Another tab has saved its own recent draft while this request is pending.
      const other = await context.newPage();
      await other.goto(ORIGIN);
      const otherRecent = await other.evaluate(() => {
        const data = JSON.stringify({ data: { size: '31~40평' }, at: Date.now() });
        localStorage.setItem('saalgu.recent.1', data);
        return data;
      });
      await complete(retried, true);
      assert.equal(await element('.receipt-id span').innerText(), fresh.id.slice(0, 10));
      assert.equal(await other.evaluate(() => localStorage.getItem('saalgu.recent.1')), otherRecent);
      assert.deepEqual(errors, []);
      await context.close();
    }
    console.log(
      'PASS delayed success/failure after back, newer van draft, independent submission identity, reload retry, another tab’s recent draft',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
