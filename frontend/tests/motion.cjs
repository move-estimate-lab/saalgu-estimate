const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Run against an isolated demo. Measure the field in document coordinates so a
// deliberate scroll is distinguishable from a layout jump while typing.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const {ORIGIN, STAFF_KEY, CHROME, WK} = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({executablePath:WK || CHROME});
  try {
    for (const reducedMotion of ['no-preference','reduce']) {
      const page = await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion});
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      const tap = q=>page.locator(q+':visible').first().tap();
      const act = key=>tap('[data-act='+key+']');
      await page.goto(ORIGIN);
      await tap('[data-value="21~45평"]');
      await tap('[data-value="포장이사"]');
      await act('deferDate');
      await page.locator('[data-act=manualAddress]').tap();
        await page.locator('#manual').fill('마포래미안푸르지오');
      await tap('[data-act=useManual]');
      await openManualFloor(page);
      const field = page.locator('#floorValue');
      await field.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const measure = () => field.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return {x:r.left,y:r.top+scrollY,width:r.width,scroll:scrollY,
          focused:el===document.activeElement,
          visible:r.top>=document.querySelector('header').getBoundingClientRect().bottom &&
            r.bottom<=document.querySelector('.quote-dock').getBoundingClientRect().top};
      });
      await page.waitForTimeout(450);
      const before=await measure();
      await field.press('1');
      await page.waitForTimeout(500);
      const first=await measure();
      await field.press('2');
      await page.waitForTimeout(500);
      const second=await measure();
      assert.equal(await field.inputValue(),'12');
      for(const m of [first,second]){
        assert(m.focused && m.visible,JSON.stringify(m));
        for(const k of ['x','y','width']) assert(Math.abs(m[k]-before[k])<2,JSON.stringify({before,m}));
      }
      assert(Math.abs(second.scroll-first.scroll)<2);
      await page.evaluate(()=>scrollTo(0,0));
      await page.waitForTimeout(320);
      assert.equal(await page.evaluate(()=>scrollY),0);
      await field.press('Enter');
      await act('liftRide');
      await continueCarryDetails(page);
      await act('pending');
      await act('contactSection');
      await page.waitForTimeout(420);
      assert(await page.locator('[data-person=name]').evaluate(el=>el===document.activeElement &&
        el.getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom));
      await page.goBack();
      await page.locator('.review-answers').waitFor();
      assert.equal(await page.locator('.contact-sheet').count(),0);
      assert.deepEqual(errors,[]);
      console.log(reducedMotion,JSON.stringify({before,first,second}));
      await page.close();
    }
  } finally {await browser.close()}
})();
