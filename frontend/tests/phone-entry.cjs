const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { WK, CHROME, ORIGIN, SHOTS } = process.env;

(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const [width, height] of [
      [320, 640],
      [360, 740],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        locale: 'ko-KR',
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(4200);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const entry = page.getByRole('button', { name: '나중에 전화받기' });
      const dial = page.getByRole('button', { name: '직접 전화 걸기 안내' });
      const checkHeader = async () => {
        const buttons = [entry, dial, page.locator('header [data-tool=more]')];
        let right = 0;
        for (const button of buttons) {
          const box = await button.boundingBox();
          assert(box.height >= 44 && box.width >= 44 && box.x >= right && box.x + box.width <= width);
          assert(box.y + box.height < 64);
          right = box.x + box.width;
        }
      };
      const sheet = page.locator('dialog[open]');
      const shot = async (name) => {
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + width + '-' + name + '.png' });
      };
      await page.goto(ORIGIN);
      await entry.waitFor();
      await checkHeader();
      await shot('entry');
      await dial.tap();
      assert.match(await sheet.innerText(), /전화 상담 체험/);
      await shot('direct');
      await sheet.locator('[data-act=back]').first().tap();
      await page.waitForFunction(() => document.activeElement?.dataset.act === 'quickDial');
      await entry.tap();
      const direct = sheet.getByRole('button', { name: '직접 걸기' });
      const time = sheet.locator('[data-call=contactTime]');
      for (const target of [direct, time, sheet.locator('[data-act=request]')]) {
        const box = await target.boundingBox();
        assert(box.height >= 44 && box.y >= 0 && box.y + box.height <= height + 1);
      }
      await shot('callback');
      await time.fill('평일 저녁');
      await direct.tap();
      await sheet.locator('[data-act=simulateDial]').waitFor();
      await shot('dial');
      await sheet.locator('[data-act=simulateDial]').tap();
      assert.match(await sheet.innerText(), /작성한 이사 정보는 공유하지 않았어요/);
      await sheet.locator('[data-act=back]').first().tap();
      await time.waitFor();
      assert.equal(await time.inputValue(), '평일 저녁');
      await sheet.locator('[data-act=back]').first().tap();
      await page.locator('.truck').tap();
      await checkHeader();
      await shot('writing');
      await dial.tap();
      await sheet.locator('#shareDial').waitFor();
      assert.equal(await sheet.locator('#shareDial').isChecked(), false);
      assert.equal(await sheet.locator('#sheetTitle').innerText(), '전화 상담 체험');
      assert.equal((await sheet.innerText()).includes('1551-2425'), false);
      await shot('with-context');
      await sheet.locator('[data-act=back]').first().tap();
      await page.waitForFunction(() => document.activeElement?.dataset.act === 'quickDial');
      assert(await page.locator('.address-search-trigger').isVisible());
      assert.deepEqual(errors, []);
      await page.close();
      console.log(width, 'phone entry PASS');
    }
  } finally {
    await browser.close();
  }
})();
