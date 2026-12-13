const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(5000);
    const el = q => page.locator(q+':visible').first();
    const tap = q => el(q).tap();
    await page.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await tap('[data-act=deferDate]');
    await tap('[data-act=manualAddress]');
    await el('#manual').fill('서울 역삼동'); await tap('[data-act=useManual]');
    await openManualFloor(page);
    await el('#floorValue').fill('4');
    await tap('[data-act=showCarry]');
    await tap('[data-act=stairsOnly]');
    await continueCarryDetails(page);
    await tap('[data-act=pending]');
    await tap('[data-act=contactSection]');
    await page.waitForTimeout(800);
    assert.doesNotMatch(await el('.contact-sheet').innerText(), /실제 이름|입력하지 마세요/);
    for (const selector of ['.required','.review-options','.verify','.optional','.requests']) {
      if (selector === '.verify') {
        await tap('.review-options>summary');
        await page.waitForTimeout(330);
      }
      const group = el('.contact-sheet '+selector);
      const trigger = group.locator(selector === '.required' ? '[data-act=terms]' : ':scope > summary');
      await trigger.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(180);
      const start = (await trigger.boundingBox()).y;
      for (const opening of [true,false]) {
        await group.evaluate(g=>{
          window.foldSamples=[];
          const end=performance.now()+420;
          function sample(){
            foldSamples.push(g.getBoundingClientRect().height);
            if(performance.now()<end) requestAnimationFrame(sample);
          }
          sample();
        });
        await trigger.tap();
        await page.waitForTimeout(450);
        const heights = await page.evaluate(()=>foldSamples);
        const distance = heights.at(-1)-heights[0];
        assert(opening ? distance>0 : distance<0, selector);
        assert(heights.some(y=>Math.abs(y-heights[0])>1 && Math.abs(y-heights.at(-1))>1), selector);
        assert(!heights.some((y,i)=>i && (y-heights[i-1])*Math.sign(distance)<-2),selector+' flashed its final height');
      }
      assert(Math.abs((await trigger.boundingBox()).y-start)<3,selector+' lost reading position');
    }
  } finally { await browser.close(); }
})();
