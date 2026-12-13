const {continueCarryDetails, deferFloorAndCarry} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Isolated demo only. Check a landmark used as an approximation and as the actual address.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, SHOTS, CHROME, WK } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const width of [320, 360, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: { 320: 640, 360: 740, 390: 844 }[width] },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(5000);
      await page.route('**/*', (r) =>
        new URL(r.request().url()).origin === ORIGIN ? r.continue() : r.abort(),
      );
      const el = (q) => page.locator(q + ':visible').first();
      const tap = (q) => el(q).tap();
      const act = (k) => tap('[data-act=' + k + ']');
      const query = (v) => el('#manual').fill(v);
      const shot = async (name) => {
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + width + '-' + name + '.png' });
      };
      await page.goto(ORIGIN);
      await tap('[data-value="21~45평"]');
      await tap('[data-value="포장이사"]');
      await act('deferDate');
      await act('manualAddress');await query('마포구청');
      const street = await el('#manual').inputValue();
      await shot('landmark');
      await page.goBack();await act('manualAddress');
      await el('#manual').fill('마포구청 근처');
      await act('useManual');
      await openManualFloor(page);
      await el('#floor').waitFor();
      await shot('nearby');
      await openManualFloor(page);
      await deferFloorAndCarry(page);
      await act('manualAddress');await query('마포구청');
      await act('useManual');
      await openManualFloor(page);
      await el('#floorValue').fill('3');
      await act('showCarry');
      await act('stairsOnly');
      await continueCarryDetails(page);
      await el('.review-sheet').waitFor();
      await page.reload();
      const review = await el('.review-route').innerText();
      assert.match(review, /마포구청 근처.*상세 미정/s);
      assert(review.includes(street.split(' · ')[0]), review);
      await shot('nearby-review');
      if (width !== 320) continue;
      await act('contactSection');
      await el('[data-person=name]').fill('가상 고객');
      await el('[data-person=phone]').fill('01000000000');
      await el('[data-required]').check();
      await act('next');
      const id = await el('.receipt-id span').innerText();
      await page.goto(ORIGIN + '/?staff#' + fs.readFileSync(STAFF_KEY, 'utf8').trim());
      await page.locator('.staff-row').filter({ hasText: id }).tap();
      const brief = await el('.staff-brief').innerText();
      assert.match(brief, /마포구청 근처.*상세 미정/s);
      assert.match(brief, /직접 입력 · 주소 확인 필요/);
      await shot('nearby-staff');
    }
    console.log('PASS nearby landmark and actual building through review and staff');
  } finally {
    await browser.close();
  }
})();
