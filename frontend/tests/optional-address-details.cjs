const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    const page = await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    await page.goto(ORIGIN);
    const tap = selector => page.locator(selector+':visible').first().tap();
    for (const selector of ['[data-value="11~20평"]','[data-value=포장이사]','[data-act=deferDate]']) await tap(selector);
    for (const index of [0,1]) {
      await selectTestApartment(page);
      const extras = page.locator('.unit-entry');
      const floor = page.locator('#floorValue');
      assert(await extras.locator('input').isVisible());
      assert(!await floor.isVisible());
      await openManualFloor(page);
      await floor.fill(index ? '3' : '5');
      await tap('[data-act=showCarry]');
      await tap('[data-act=stairsOnly]');
      await continueCarryDetails(page);
      if (!index) await page.locator('.address-search-trigger').waitFor();
    }
    await page.locator('#reviewPrice').waitFor();
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
