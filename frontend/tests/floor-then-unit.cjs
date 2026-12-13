const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    for (const van of [false,true]) {
      const page = await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      page.setDefaultTimeout(4500);
      const tap = selector => page.locator(selector+':visible').first().tap();
      const area = async value => {
        await tap('[data-act=manualAddress]');
        await page.locator('#manual').fill(value); await tap('[data-act=useManual]');
        if (van) await tap('[data-act=continueVanAddress]');
      };
      await page.goto(ORIGIN);
      if (van) {
        await tap('.truck');
        await area('서울 망원동');await area('서울 연희동');await tap('[data-value=together]');
      } else {
        for (const s of ['[data-value="11~20평"]','[data-value=포장이사]','[data-act=deferDate]']) await tap(s);
      }
      for (const i of [0,1]) {
        if (!van) await area(i ? '서울 연희동' : '서울 망원동');
        const floor = page.locator('#floorValue');
        await openManualFloor(page);await floor.fill('12');
        if (i === 0) await floor.press('Enter');
        else await tap('[data-act=showCarry]');
        await page.locator('.quick-transport').waitFor();
        assert.equal(await page.locator('.place-editor,#floor,.detail-address,.unit-entry,.place-recap').count(),0);
        const last = page.locator('[data-answer=togglePlace]');
        assert.match(await last.innerText(),/12층/);
        await tap('.answer-turn summary');
        const row=page.locator('.answer-history [data-act=unit'+i+']').last();
        await row.tap();
        const unit=page.locator('[data-field=detail'+i+']');
        await unit.fill(i ? '1202호' : '2동 1202호');
        await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
        await last.waitFor();
        if (await page.locator('.answer-turn details[open]').count()) await tap('.answer-turn summary');
        assert.equal(await page.locator('#floor').count(),0);
        assert.match(await last.innerText(),/12층/);
        await tap('[data-act=stairsOnly]');
        await continueCarryDetails(page);
      }
      if (van) await page.locator('.cargo-picker').waitFor();
      else {
        await page.locator('#reviewPrice').waitFor();
        await page.locator('.review-route').waitFor();
        assert.match(await page.locator('.review-route').innerText(), /2동 · 1202호/);
      }
      await page.close();
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
