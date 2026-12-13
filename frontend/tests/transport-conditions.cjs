const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    const p=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    p.setDefaultTimeout(5000);
    const el=q=>p.locator(q+':visible').first(),tap=q=>el(q).tap(),act=a=>tap('[data-act='+a+']');
    await p.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await act('deferDate');
    await act('manualAddress');
    await el('#manual').fill('서울 역삼동'); await act('useManual');
    await openManualFloor(p);
    await el('#floorValue').fill('4');
    await act('showCarry');
    const cards = p.locator('.quick-transport .carry-grid .carry');
    assert.equal(await cards.last().getAttribute('data-act'),'unsureTransport');
    assert.equal(await p.locator('#finish,.carry-heading button').count(),0);
    const originalCards = await cards.allTextContents();
    const stairs = p.locator('.carry[data-act=stairsOnly]');
    assert(await stairs.getByText('층수에 따라 계산', {exact:true}).isVisible());
    assert(await stairs.locator('.fee').isVisible());
    assert(await p.locator('.carry-grid [data-act=unsureTransport]').isVisible());
    assert(await p.locator('.carry-grid [data-act=sky] .fee').isVisible());
    assert.equal(await p.locator('#tail [data-act=otherTransport], #tail [data-key=lift0], #tail [data-key=use0]').count(),0);
    await act('stairsOnly');
    await continueCarryDetails(p);
    await act('pending');
    await act('finishPackingInventory');
    await act('transport0');
    const noBuildingQuestions = async () => {
      assert.equal(await p.locator('#building .building-history, #tail [data-act=otherTransport], #tail [data-key=lift0], #tail [data-key=use0]').count(),0);
    };
    assert.deepEqual(await cards.allTextContents(), originalCards);
    assert(await stairs.getByText('층수에 따라 계산', {exact:true}).isVisible());
    assert(await stairs.locator('.fee').isVisible());
    assert(await p.locator('.carry-grid [data-act=unsureTransport]').isVisible());
    for (const [action, summary] of [['liftRide','엘리베이터 이용'],['unsureTransport','상담 후 결정'],['stairsOnly','계단 이용']]) {
      await noBuildingQuestions();
      const choice = el('[data-act='+action+']');
      await choice.tap();
      await el('#reviewPrice').waitFor();
      assert((await el('[data-act=transport0]').innerText()).includes(summary));
      if (action !== 'stairsOnly') await act('transport0');
    }
  } finally {await browser.close()}
})();
