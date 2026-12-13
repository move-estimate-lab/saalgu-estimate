const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
// Isolated demo only. Check address-first routing, scoped corrections and staff handoff.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, CHROME, WK, SHOTS } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const scenario of ['direct', 'unknown', 'change', 'early']) {
      const page = await browser.newPage({
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
        locale: 'ko-KR',
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      let n = 0;
      const el = (q) => page.locator(q + ':visible').first();
      async function shot() {
        await page.waitForTimeout(330);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (SHOTS)
          await page.screenshot({ path: SHOTS + '/' + scenario + String(++n).padStart(2, '0') + '.png' });
      }
      async function tap(q) {
        const target = el(q);
        if (scenario === 'direct') {
          const r = await target.boundingBox();
          assert(r && r.y >= 0 && r.y + r.height <= 740, 'off screen ' + q);
          await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
        } else await target.tap();
        await shot();
      }
      const act = (k) => tap('[data-act=' + k + ']');
      const option = (k) => tap('[data-act=vanOption][data-value=' + k + ']');
      async function address(value) {
        await el('[data-act=manualAddress]').tap();
        await el('#manual').fill(value);
        await el('#manual').waitFor();
        await shot();
        await tap('[data-act=useManual]');
        await act('continueVanAddress');
      }
      await page.goto(ORIGIN);
      await shot();
      await tap('.truck');
      assert(await el('.address-search-trigger').isVisible());
      if (scenario === 'early') {
        await tap('.dock-open');
        await tap('[data-tool=previewVan][data-value=vehicle]');
        await tap('[data-tool=applyService][data-value="단순 운송"]');
      }
      if (scenario === 'unknown') {
        await act('deferOrigin');
        await act('pending');
        await option('unsure');
      } else {
        await address('마포구청');
        await address('강남구청');
        if (scenario !== 'early') {
          assert.doesNotMatch(await el('.van-options').innerText(), /만 원/);
          await tap('[data-tool=allVanRates]');
          assert.match(await el('#quoteTools').innerText(), /8~10만 원/);
          await tap('#quoteTools [data-tool=close]');
          await option(scenario === 'change' ? 'crew' : 'vehicle');
        }
      }
      if (scenario === 'change') {
        await openManualFloor(page);
        await el('#floorValue').fill('3');
        await act('showCarry');
        await act('stairsOnly');
        await continueCarryDetails(page);
        await openManualFloor(page);
        await el('#floorValue').fill('1');
        await act('showCarry');
        await act('groundCarry');
        await continueCarryDetails(page);
        await addCargo(page,'세탁기');
        await el('.cargo-picker select[data-appliance-index]').selectOption('드럼형');
        await tap('.cargo-picker [data-tool=plus]');
      }
      await act('cargoDone');
      if (scenario === 'change') {
        await tap('.van-recap summary');
        await tap('[data-act=vanJump][data-value=origin]');
        await address('송파구청');
        await openManualFloor(page);
        await el('#floorValue').fill('2');
        await act('showCarry');
        await act('liftRide');
        await continueCarryDetails(page);
        await el('#dateValue').waitFor();
        await page.reload();
        assert.match(await el('.last-answer').innerText(), /세탁기\(드럼형\) 2개/);
      }
      await act(['unknown', 'change'].includes(scenario) ? 'deferDate' : 'continueTrip');
      const review = await el('.review-sheet').innerText();
      const stopAddresses = () => page.locator('.review-sheet .review-stop-address').allTextContents();
      const customerAddresses = await stopAddresses();
      assert.equal(customerAddresses.length, 2);
      if (scenario === 'change') assert.match(review, /송파구청[\s\S]*강남구청/);
      if (scenario === 'direct') assert.match(review, /8~10만 원/);
      if (scenario === 'unknown') assert.match(review, /출발지 미정/);
      await act('contactSection');
      await el('[data-person=name]').fill('가상 운송');
      await el('[data-person=phone]').fill('01000000000');
      await el('[data-required]').check();
      await shot();
      await act('next');
      const id = await el('.receipt-id span').innerText();
      await page.goto(ORIGIN + '/?staff#' + fs.readFileSync(STAFF_KEY, 'utf8').trim());
      await page.locator('.staff-row').filter({ hasText: id }).tap();
      const staffStops = page.locator('.case-paper .review-route .stop');
      await staffStops.last().waitFor();
      assert.deepEqual(await stopAddresses(), customerAddresses, '직원 견적서에 접수 당시 주소 두 곳이 순서대로 표시되어야 함');
      if (scenario === 'change') {
        const [from, to] = await staffStops.allInnerTexts();
        assert.match(from, /송파구청[\s\S]*2층[\s\S]*엘리베이터/);
        assert.match(to, /강남구청[\s\S]*1층/);
        assert.doesNotMatch(from, /마포구청/);
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log(scenario, 'PASS');
    }
  } finally {
    await browser.close();
  }
})();
