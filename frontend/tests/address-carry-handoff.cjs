const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async()=>{
  const browser = await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    for(const van of [false,true]){
      const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      page.setDefaultTimeout(4000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const tap=q=>page.locator(q+':visible').first().tap();
      const act=k=>tap('[data-act="'+k+'"]');
      const area=async a=>{await act('manualAddress');await page.locator('#manual').fill(a); await act('useManual');if(van) await act('continueVanAddress')};
      const checked=async(i,floor)=>{
        const field=page.locator('#floorValue');
        await openManualFloor(page);await field.fill(floor);await field.press('Enter');
        await page.locator('.quick-transport').waitFor();
        assert.match(await page.locator('[data-answer=togglePlace] > span').innerText(),new RegExp(floor+'층'));
      };
      await page.goto(ORIGIN);
      if(van){
        await tap('.truck');await area('서울 망원동');await area('서울 연희동');await tap('[data-value=together]');
      }else {
        await tap('[data-value="11~20평"]');await tap('[data-value=포장이사]');await act('deferDate');await area('서울 망원동');
      }
      if(!van){
        await page.locator('[data-field=detail0]').fill('101동 301호');await page.locator('[data-field=detail0]').press('Enter');
      }
      await checked(0,'3');
      await page.goBack();await page.locator('#floorValue:visible').waitFor();
      assert.equal(await page.locator('#floorValue').inputValue(),'3');
      await act('showCarry');await act('stairsOnly');
await continueCarryDetails(page);
      if(!van) {await act('manualAddress');await page.locator('#manual').fill('서울 연희동');await tap('dialog .sheet-close');}
      await tap('.answer-turn summary');
      await act('unit0');
      if(!van) assert.equal(await page.locator('[data-field=detail0]').inputValue(),'101동 301호');
      await page.locator('[data-field=detail0]').fill('101동 301호, 후문');await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
      if(!van){
        await act('manualAddress');assert.equal(await page.locator('#manual').inputValue(),'서울 연희동'); await act('useManual');
      }
      await checked(1,'12');await act('liftRide');
await continueCarryDetails(page);
      if(van) await page.locator('.cargo-picker').waitFor();else await page.locator('.review-route').waitFor();
      if(van) await tap('.answer-turn summary');
      await act('unit1');assert.equal(await page.locator('[data-field=detail1]').inputValue(),'');
      await page.locator('[data-field=detail1]').fill('1202호');await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
      if(van) await tap('.answer-turn summary');
      await act('unit1');assert.equal(await page.locator('[data-field=detail1]').inputValue(),'1202호');
      await page.locator('[data-field=detail1]').fill('취소');await act('cancelEdit');
      if(!van){
        assert.match(await page.locator('.review-answers').innerText(),/301호, 후문/);
        assert.match(await page.locator('.review-answers').innerText(),/1202호/);
        assert.doesNotMatch(await page.locator('.review-answers').innerText(),/취소/);
      }
      assert.deepEqual(errors,[]);await page.close();
      console.log(van?'van pass':'packing pass');
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
