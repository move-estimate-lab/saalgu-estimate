const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
// Adding a building number before the first floor must leave the floor editor reachable.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, WK, CHROME, SHOTS } = process.env;
assert(ORIGIN);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const width of [320,360,390,430]) {
      const page = await browser.newPage({
        viewport: {width, height: width === 320 ? 640 : 740},
        isMobile:true, hasTouch:true, reducedMotion:'reduce', locale:'ko-KR',
      });
      page.setDefaultTimeout(5000);
      await page.route('**/*', r => r.request().url().startsWith(ORIGIN + '/') ? r.continue() : r.abort());
      const el = q => page.locator(q + ':visible').first();
      const tap = q => el(q).tap();
      await page.goto(ORIGIN);
      await tap('.truck');
      for (const area of ['서울 망원동','서울 연희동']) {
        await tap('[data-act=manualAddress]');
        await el('#manual').fill(area); await tap('[data-act=useManual]');
        if (area === '서울 망원동') {
          const input = el('[data-field=detail0]');
          await input.fill('2동 301호');
          await input.press('Enter');
          assert.equal(await input.inputValue(),'2동 301호');
        }
        await tap('[data-act=continueVanAddress]');
      }
      await tap('[data-value=together]');
      const addressOnce = async () => {
        const text = await el('main').innerText();
        assert.equal(text.split('망원동').length - 1, 1, text);
      };
      await addressOnce();
      await tap('.van-recap summary');
      await addressOnce();
      assert(await el('[data-act=vanJump][data-value=origin]').isVisible());
      await tap('.van-recap summary');
      assert.equal(await page.locator('.place-editor summary.show-stop, .stop-summary').count(),0);
      await openManualFloor(page);
      assert(await el('#floorValue').isVisible());
      if (SHOTS) await page.screenshot({path:SHOTS + '/editor-' + width + '.png'});
      await openManualFloor(page);
      await el('#floorValue').fill('3');
      await tap('[data-act=showCarry]');
      await tap('[data-act=stairsOnly]');
      await continueCarryDetails(page);
      await openManualFloor(page);
      await el('[data-field=f1]').fill('2');
      await tap('[data-act=showCarry]');
      await tap('[data-act=liftRide]');
      await continueCarryDetails(page);
      await addCargo(page,'책상');
      await tap('[data-act=cargoDone]');
      await tap('[data-act=deferDate]');
      await page.locator('.review-route').waitFor();
      assert.match(await el('.review-route').innerText(), /2동 · 301호/);
      if (SHOTS) await page.screenshot({path:SHOTS + '/unit-' + width + '.png'});
      await page.close();
      console.log(width,'PASS');
    }
  } finally { await browser.close(); }
})();
