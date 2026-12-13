const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { WK, CHROME, ORIGIN, SHOTS } = process.env;
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const width of [320, 360]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 320 ? 640 : 800 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      page.setDefaultTimeout(3500);
      await page.route('**/*', (route) =>
        new URL(route.request().url()).origin === ORIGIN ? route.continue() : route.abort(),
      );
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const tap = (selector) =>
        page
          .locator(selector + ':visible')
          .first()
          .tap();
      const capture = async (name) => {
        assert(
          await page.evaluate(() =>
            [document.documentElement, document.querySelector('#quoteTools')]
              .filter(Boolean)
              .every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          name,
        );
        if (SHOTS) {
          await page.waitForTimeout(350);
          await page.screenshot({ path: SHOTS + '/' + width + '-budget-' + name + '.png' });
        }
      };
      await page.goto(ORIGIN);
      await tap('[data-value="11~20평"]');
      await tap('main [data-tool=compare]');
      assert.match(await page.locator('.compare-lead').innerText(), /날짜 할증/);
      await capture('rates');
      const packing = page.locator('.packing-rate[data-staff="필요해요"]');
      assert.match(await packing.innerText(), /선택/);
      await packing.tap();
      for (const step of ['schedule', 'origin']) {
        if (step === 'origin') await tap('.date-undecided');
        await page.locator('.dock-amount').waitFor();
        assert.equal(await page.locator('.quote-dock button:visible').count(), 1);
        await capture(step);
        await tap('.dock-amount');
        await page.locator('#quoteTools .cost-panel').waitFor();
        await capture(step + '-detail');
        await tap('#quoteTools .cost-actions [data-tool=compare]');
        await page.locator('#quoteTools .packing-compare').waitFor();
        await capture(step + '-comparison');
        await tap('#quoteTools .panel-back[data-tool=quote]');
        await page.locator('#quoteTools .cost-panel').waitFor();
        await tap('#quoteTools [data-tool=close]');
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
