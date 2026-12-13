// Delayed postcode responses must not interrupt manual entry or move the recovery actions.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const origin = new URL(process.env.ORIGIN || 'http://127.0.0.1:48762').origin;
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const width of [320, 360, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: { 320: 640, 360: 740, 390: 844 }[width] },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const el = (q) => page.locator(q + ':visible').first();
      const tap = (q) => el(q).tap();
      const act = (key) => tap('[data-act=' + key + ']');
      const y = async (q) => (await el(q).boundingBox()).y;
      let release;
      const hold = () =>
        new Promise((resolve) => {
          release = resolve;
        });
      let gate = hold();
      await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.continue();
        if (!url.pathname.endsWith('/postcode.v2.js') || !(await gate)) return route.abort();
        return route.fulfill({
          contentType: 'application/javascript',
          body: `
          window.kakao = {Postcode: class {
            constructor(options) { this.select = options.oncomplete; }
            embed(box) {
              const button = document.createElement('button');
              button.textContent = '가상 검색 결과';
              button.onclick = () => this.select({address:'가상 검색 결과'});
              box.append(button);
            }
          }};
        `,
        });
      });
      await page.goto(origin);
      await tap('.truck');
      await tap('.address-search-trigger');
      const lookup = page.locator('#postalLookup');
      await lookup.waitFor();
      const closeY = await y('#postalLookup [data-act=closeLookup]');
      release(false);
      await lookup.locator('.lookup-guide').filter({hasText:'연결하지'}).waitFor();
      assert.equal(await y('#postalLookup [data-act=closeLookup]'),closeY);
      await act('closeLookup');
      await act('manualAddress');
      const inputY = await y('#manual');
      await el('#manual').fill('서울 역삼동');
      assert.equal(await y('#manual'),inputY);
      await act('useManual');
      assert.match(await page.locator('main').innerText(), /역삼동/);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS delayed postcode recovery and manual address', width);
    }
  } finally {
    await browser.close();
  }
})();
