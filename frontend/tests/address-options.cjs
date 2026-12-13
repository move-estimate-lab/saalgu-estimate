const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const b = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const [width, height] of [
      [320, 640],
      [360, 740],
      [390, 844],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      p.setDefaultTimeout(5000);
      const el = (q) => p.locator(q + ':visible').first();
      const tap = (q) => el(q).tap();
      const action = (name) => tap('[data-act=' + name + ']');
      const snap = async (step) => {
        await p.evaluate(() => document.fonts.ready);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
        if (process.env.SHOTS)
          await p.screenshot({ path: process.env.SHOTS + '/' + width + '-' + step + '.png' });
      };
      await p.goto(process.env.ORIGIN || 'http://127.0.0.1:48762/');
      await tap('.truck');
      await action('manualAddress');
      await el('#manual').fill('서울 중구 세종대로 110');
      await action('useManual');
      await action('continueVanAddress');
      await el('.pending-link').waitFor();
      await snap('destination');
      assert.equal(await p.locator('.dock-step button:visible').count(),0);
      assert(await el('.pending-link').isVisible());
      await action('manualAddress');
      await el('#manual').fill('서울 성동구'); await action('useManual');
      await action('continueVanAddress');
      await tap('[data-value=vehicle]');await action('cargoDone');await action('continueTrip');
      await p.locator('.review-route').waitFor();
      assert.match(await el('.review-answers').innerText(), /서울 성동구/);
      await snap('area-summary');
      await p.close();
      console.log('PASS optional destination and region handoff', width);
    }
  } finally {
    await b.close();
  }
})();
