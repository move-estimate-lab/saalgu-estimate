const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
// Run against an isolated demo. No consultation is submitted.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, WK, CHROME } = process.env;
assert(ORIGIN);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const deferFirst of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(5000);
      const visible = q => page.locator(q + ':visible').first();
      const tap = q => visible(q).tap();
      const act = name => tap('[data-act=' + name + ']');
      const review = async () => {
        await page.locator('.review-route').waitFor();
        const summary = await visible('.review-sheet').innerText();
        assert.match(summary, /책상\s*1개/);
        assert.match(summary, /3층[\s\S]*2층/);
        assert.match(await visible('.included-charges').innerText(), /큰 짐 1~2만 원/);
        return summary;
      };
      const choose = async index => {
        await tap('#dateValue');
        const days = page.locator('[data-tool=day]:enabled:visible');
        if (await days.count() < 2) {
          await tap('[data-tool=month][data-value="1"]');
        }
        await days.nth(index).tap();
        await tap('[data-tool=applyDay]');
      };
      if (deferFirst) await page.clock.setFixedTime(new Date('2030-01-31T12:00:00'));
      await page.goto(ORIGIN);
      await tap('.truck');
      for (const address of ['마포구청', '강남구청']) {
        await visible('[data-act=manualAddress]').tap();
        await visible('#manual').fill(address);
        await tap('[data-act=useManual]');
      await tap('[data-act=continueVanAddress]');
      }
      await tap('[data-act=vanOption][data-value=together]');
      for (const floor of ['3', '2']) {
        await openManualFloor(page);
        await visible('#floorValue').fill(floor);
        await act('showCarry');
        await act('liftRide');
        await continueCarryDetails(page);
      }
      await addCargo(page,'책상');
      await act('cargoDone');
      if (deferFirst) {
        await act('deferDate');
        assert.match(await review(), /날짜\s+미정/);
        await page.goBack();
      }
      await choose(0);
      const first = await review();
      assert.match(first, /년 .*월 .*일/);
      await page.goBack();
      await choose(0);
      assert.equal(await review(), first);
      await page.goBack();
      await choose(1);
      assert.equal(await page.locator('[data-act=confirm]:visible').count(), 0);
      assert.notEqual(await review(), first);
      await page.close();
      console.log('Van dates PASS', deferFirst ? 'deferred, month end' : 'first exact day');
    }
  } finally {
    await browser.close();
  }
})();
