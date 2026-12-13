const {continueCarryDetails, deferFloorAndCarry} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict'),
  fs = require('fs'),
  pw = require(process.env.PW || 'playwright');
(async () => {
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
  try {
    for (const width of [320, 390]) {
      const p = await b.newPage({
        viewport: { width, height: width === 320 ? 640 : 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
        locale: 'ko-KR',
      });
      const errors = [];
      p.on('pageerror', (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      p.setDefaultTimeout(5000);
      if (!process.env.LIVE_POSTCODE) await p.route('https://**/*', (route) => route.abort());
      const l = (q) => p.locator(q + ':visible').first(),
        tap = (q) => l(q).tap(),
        a = (k) => tap('[data-act="' + k + '"]'),
        v = (k) => tap('[data-value="' + k + '"]'),
        query = () => l('#manual');
      async function snap(n) {
        await p.waitForTimeout(process.env.LIVE_POSTCODE ? 1250 : 220);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          await p.screenshot({ path: process.env.SHOTS + '/' + width + n + '.png' });
        }
      }
      try {
        await p.goto(origin);
        await v('11~20평');
        await v('포장이사');
        await p.locator('.plan-recap > summary').tap();
        await p.locator('.plan-recap [data-act=changeStaff]').tap();
        await v('필요 없어요');
        await a('deferDate');
        await a('manualAddress');await query().fill('서울 강남구');
        await snap('typed');
        await p.goBack();
        await a('manualAddress');await query().waitFor();
        assert.equal(await query().inputValue(), '서울 강남구');
        await p.getByRole('dialog').getByRole('button',{name:'닫기',exact:true}).tap();
        await a('manualAddress'); await a('useManual');
        await openManualFloor(p);
        await l('#floor').waitFor();
        await snap('origin');
        await openManualFloor(p);
        await deferFloorAndCarry(p);
        await a('manualAddress');await query().fill('부산 해운대구');await p.goBack();
        await snap('dest');
        await a('manualAddress'); await a('useManual');
        await openManualFloor(p);
        await l('#floor').waitFor();
        await snap('destinationArea');
        if (width === 320) {
          await openManualFloor(p);
          await deferFloorAndCarry(p);
        } else {
          await openManualFloor(p);
          await l('[data-field=f1]').fill('2');
          await a('showCarry');
          assert.equal(await l('[data-act=deferBuilding]').count(), 0);
          await a('stairsOnly');
          await continueCarryDetails(p);
        }
        await l('.review-answers').waitFor();
        await snap('review');
        await p.locator('.review-route').waitFor();
        assert.match(await l('.review-answers').innerText(), /서울 강남구.*상세 미정/s);
        assert.match(await l('.review-answers').innerText(), /부산 해운대구.*상세 미정/s);
        if (width === 390) assert.match(await l('.review-route').innerText(), /2층.*계단/s);
        await tap('.review-route [data-act=edit2]');
        await a('manualAddress');
        await l('#manual').fill('서울 중구 세종대로 110');
        await a('useManual');
        await openManualFloor(p);
        await l('#floor').waitFor();
        assert.doesNotMatch(await l('.place-editor').innerText(), /상세 미정/);
        const second = await b.newPage({
          viewport: { width, height: width === 320 ? 640 : 844 },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
          locale: 'ko-KR',
        });
        second.setDefaultTimeout(5000);
        const act = (k) =>
          second
            .locator('[data-act="' + k + '"]:visible')
            .first()
            .tap();
        await second.goto(origin);
        await second.locator('[data-value="11~20평"]').first().tap();
        await second.locator('[data-value="포장이사"]').first().tap();
        await second.locator('.plan-recap > summary').tap();
        await second.locator('.plan-recap [data-act=changeStaff]').tap();
        await second.locator('[data-value="필요 없어요"]').first().tap();
        await act('deferDate');
        await act('manualAddress');
        await second.locator('#manual').fill('서울 강남구'); await act('useManual');
        await openManualFloor(second);
        await second.locator('[data-field=f0]').fill('2');
        await act('showCarry');
        await act('stairsOnly');
        await continueCarryDetails(p);
        await second.locator('[data-tool=more]').tap();
      await second.locator('[data-tool=optionalArea]').tap();
        await second.locator('[data-field=area]').fill('서울 관악구');
        await second.waitForTimeout(300);
        const building = await second.locator('[data-act=regionBuilding]').boundingBox();
        const dock = await second.locator('.quote-dock').boundingBox();
        assert(building.y >= 0 && building.y + building.height <= dock.y, JSON.stringify({ building, dock }));
        if (process.env.SHOTS)
          await second.screenshot({ path: process.env.SHOTS + '/' + width + 'pendingBuilding.png' });
        await act('regionBuilding');
        await openManualFloor(second);
        await second.locator('[data-field=f1]').fill('2');
        await act('showCarry');
        await act('stairsOnly');
        await continueCarryDetails(p);
        const summary = second.locator('.review-route');
        await summary.waitFor();
        assert.match(await summary.innerText(), /강남구.*2층.*계단.*관악구.*2층.*계단/s);
        if (process.env.SHOTS)
          await second.screenshot({ path: process.env.SHOTS + '/' + width + 'bothStairs.png' });
        await second.close();
        assert.deepEqual(errors, []);
        console.log('PASS region search', width);
      } catch (e) {
        console.log((await p.locator('body').innerText()).slice(-450));
        await snap('failed');
        throw e;
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
