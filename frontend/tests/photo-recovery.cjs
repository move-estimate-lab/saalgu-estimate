const { addCargo, openCargo, finishCargo } = require('./add-cargo.cjs');
// Isolated demo. Use a screenshot of the demo itself, never a personal photo.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, CHROME, WK } = process.env;
assert.equal(process.env.REVIEW_ONLY, '1');
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const skip of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 320, height: 640 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      let release,
        attempts = 0;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (!url.startsWith(ORIGIN + '/') && !url.startsWith('blob:' + ORIGIN + '/')) return route.abort();
        if (new URL(url).pathname.startsWith('/api/') && !url.endsWith('/api/preview')) {
          errors.push(new URL(url).pathname);
          return route.abort();
        }
        if (url.endsWith('/assets/model/model.json') && ++attempts === 1) {
          await gate;
          return route.fulfill({ status: 503, body: 'unavailable' });
        }
        return route.continue();
      });
      const el = (q) => page.locator(q).first();
      const tap = (q) => el(q + ':visible').tap();
      const tool = (name) => tap('[data-tool=' + name + ']');
      await page.goto(ORIGIN);
      const photo = { name: 'demo.png', mimeType: 'image/png', buffer: await page.screenshot() };
      await tap('.truck');
      await tap('[data-act=deferOrigin]');
      await tap('[data-act=pending]');
      await tap('[data-act=vanOption][data-value=together]');
      await openCargo(page);
      await addCargo(page, '책상');
      await tap('.photo-access > summary');
      const positions = () =>
        page.locator('#quoteTools').evaluate((panel) => {
          const scroll = panel.querySelector('.inventory-scroll');
          const top = (selector) => panel.querySelector(selector).getBoundingClientRect().top;
          return [
            top('.tool-head'),
            top('.inventory-total'),
            top('.inventory-heading'),
            top('.quick-items') + scroll.scrollTop,
          ].map(Math.round);
        });
      const initial = await positions();
      const request = page.waitForRequest('**/assets/model/model.json', { timeout: 30000 });
      await el('[data-photo-input]').setInputFiles(photo);
      await request;
      await el('.photo-loading').waitFor();
      assert.deepEqual(await positions(), initial);
      const count = el('.item-count');
      await count.fill('3');
      if (skip) {
        await tool('cancelPhoto');
        const response = page.waitForResponse('**/assets/model/model.json');
        release();
        await response;
        await el('[data-tool=confirmItems]').waitFor();
        assert.equal(await page.locator('.photo-access [role=status]').textContent(), '');
        assert.equal(await page.locator('.photo-row').count(), 0);
      } else {
        release();
        await el('[data-tool=retryPhoto]').waitFor();
        assert(await count.evaluate((input) => input === document.activeElement));
        assert.deepEqual(await positions(), initial);
        await tool('retryPhoto');
        await el('.photo-row').waitFor({ timeout: 120000 });
        assert.equal(attempts, 2);
        assert.deepEqual(await positions(), initial);
        await el('[data-photo-input]').setInputFiles(photo);
        await page.getByText(/이미 추가한 사진/).waitFor({ timeout: 120000 });
        assert.equal(await page.locator('.photo-row').count(), 1);
        for (const total of [2, 3]) {
          await el('[data-photo-input]').setInputFiles({ ...photo, buffer: await page.screenshot() });
          await page
            .locator('.photo-row')
            .nth(total - 1)
            .waitFor({ timeout: 120000 });
          assert.deepEqual(await positions(), initial);
        }
        assert.equal(await page.locator('[data-photo-input]').count(), 0);
        assert.match(await el('.photo-tip').innerText(), /3장/);
        for (let i = 0; i < 3; i++) await tool('removePhoto');
        assert(await el('[data-photo-input]').isVisible());
      }
      assert.equal(await count.inputValue(), '3');
      await finishCargo(page);
      assert.match(await page.locator('[data-chat-reply=cargo]').innerText(), /3개/);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(
        skip ? 'skip and ignore late failure PASS' : 'retry, deduplicate and preserve manual input PASS',
      );
    }
  } finally {
    await browser.close();
  }
})();
