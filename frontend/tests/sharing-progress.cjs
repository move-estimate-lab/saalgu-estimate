// Hold local responses until the user has tapped again or left the sheet.
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
const pw = require(PW || 'playwright');
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 480 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(4000);
    let release,
      response,
      creates = 0,
      revokes = 0;
    const hold = () => {
      response = new Promise((resolve) => (release = resolve));
    };
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(ORIGIN).origin) return route.abort();
      if (url.pathname === '/api/link') {
        const id = ++creates;
        await response;
        return route.fulfill({
          json: { token: 'sample-' + id, pin: '000000', revoke: 'sample', expires: Date.now() / 1000 + 3600 },
        });
      }
      if (url.pathname === '/api/revoke') {
        revokes++;
        await response;
        return route.fulfill({ json: { ok: true } });
      }
      return route.continue();
    });
    await page.addInitScript(() => {
      window.copies = 0;
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText() {
            window.copies++;
            return new Promise((resolve, reject) => {
              window.failCopy = () => reject(Error('Simulated copy failure'));
            });
          },
        },
      });
    });
    const el = (s) => page.locator(s + ':visible').first();
    const action = (k) => el('#quoteTools [data-tool=' + k + ']');
    const tap = (k) => action(k).tap();
    const top = async (node) => (await node.boundingBox()).y;
    const center = (node) => node.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const doubleTap = async (key) => {
      const button = action(key);
      await center(button);
      const r = await button.boundingBox();
      for (let i = 0; i < 2; i++) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      assert.equal(await button.getAttribute('aria-busy'), 'true');
      assert(await button.evaluate((node) => node === document.activeElement), key + ' lost focus');
      assert(Math.abs((await top(button)) - r.y) < 1, key + ' moved while busy');
      return r.y;
    };
    await page.goto(ORIGIN);
    await el('[data-value="11~20평"]').tap();
    await el('[data-value="포장이사"]').tap();
    await el('header [data-tool=more]').tap();
    await tap('library');
    await el('.plan-detail summary').tap();
    await center(action('savePlan'));
    const saveTop = await top(action('savePlan'));
    await tap('savePlan');
    assert(await el('.plan-detail').evaluate((e) => e.open));
    assert(Math.abs((await top(el('.saved-status'))) - saveTop) < 1);
    await el('.share-links summary').tap();
    await tap('makeLink');
    hold();
    await doubleTap('publishLink');
    release();
    await el('#shareUrl').waitFor();
    assert.equal(creates, 1);
    const urlTop = await doubleTap('copy');
    await page.evaluate(() => window.failCopy());
    await el('#copyHelp').waitFor();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    assert(Math.abs((await top(action('copy'))) - urlTop) < 0.5);
    await tap('close');
    await el('header [data-tool=more]').tap();
    await tap('library');
    hold();
    const revokeTop = await doubleTap('revokeLink');
    release();
    await el('.revoked-status').waitFor();
    assert.equal(revokes, 1);
    assert(Math.abs((await top(el('.revoked-status'))) - revokeTop) < 1);
    await el('.share-links summary').tap();
    await tap('makeLink');
    hold();
    await doubleTap('publishLink');
    await tap('close');
    await el('header [data-tool=more]').tap();
    const abandoned = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/revoke');
    release();
    await abandoned;
    assert.equal(await el('#quoteTools').getAttribute('data-page'), 'more');
    assert.equal(revokes, 2);
    console.log('PASS expanded save, delayed duplicate taps, copy fallback, revoke and late response');
  } finally {
    await browser.close();
  }
})();
