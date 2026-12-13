const assert = require('node:assert/strict');
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const [choice, expected] of [['vehicle', '단순 운송'], ['crew', '일반이사']]) {
      const p = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      p.setDefaultTimeout(5000);
      const act = name => p.locator('[data-act="' + name + '"]:visible').first().tap();
      const draft = () => p.evaluate(() => JSON.parse(sessionStorage.getItem('progressDraft')).d);
      await p.goto(ORIGIN);
      await p.locator('.truck').tap();
      await act('deferOrigin');
      await act('pending');
      await p.locator('[data-act=vanOption][data-value="' + choice + '"]').tap();
      await act('cargoDone');
      const storage = p.getByRole('button', { name: /보관 후에 받아요/ });
      const box = await storage.boundingBox();
      assert(box.y >= 0 && box.y + box.height <= 640);
      if (SHOTS) await p.screenshot({path: SHOTS + '/schedule.png'});
      await storage.tap();
      await p.locator('.storage-dates [data-field=pickupDate]').waitFor();
      assert.equal((await draft()).storagePacking, expected);
      await p.locator('#storagePeriod').fill('2주');
      if (SHOTS) await p.screenshot({path: SHOTS + '/storage.png'});
      await p.locator('[data-answer=removeStorage]').click();
      assert.equal((await draft()).type, expected);
      await storage.tap();
      assert.equal(await p.locator('#storagePeriod').inputValue(), '2주');
      await act('continueStorage');
      await p.locator('.review-sheet').waitFor();
      assert.match(await p.locator('.review-sheet').innerText(), /보관/);
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
