const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {addCargo} = require('./add-cargo.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {ORIGIN, STAFF_KEY, PW, CHROME, WK} = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function journey(browser, reserve) {
  const p = await browser.newPage({viewport:{width:390,height:800}, isMobile:true,hasTouch:true});
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  let latest;
  p.on('response', async r => { if (r.url().endsWith('/api/preview') && r.ok()) latest = (await r.json().catch(()=>({}))).quote; });
  const el = q => p.locator(q+':visible').first();
  const tap = q => el(q).tap();
  const act = k => tap('[data-act='+k+']');
  const book = p.getByRole('button',{name:'예약하기',exact:true});
  try {
    await p.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await tap('#dateValue');
    await p.locator('[data-tool=day]:enabled').last().tap();
    await p.getByText('이 날짜로 선택').tap();
    for(const street of ['서울 마포구 월드컵로 120','서울 서대문구 연희로 48']){
      await act('manualAddress');
      await el('#manual').fill(street);
      await act('useManual');
      await openManualFloor(p);
      await el('#floorValue').fill('3');
      await act('showCarry');
      await act('liftRide');
      await continueCarryDetails(p);
    }
    await tap('[data-item-icon=책상]');
    const sheet = p.locator('#choiceSheet');
    for (const name of ['기본 책상','120cm','담기']) await sheet.getByRole('button',{name,exact:true}).tap();
    await p.locator('[data-work-slot] details').filter({has:p.locator('[data-item-work=selfDisassembly]')}).last().locator('summary').click();
    await p.getByRole('checkbox',{name:'직접 분해',exact:true}).check();
    await p.getByRole('radio',{name:'큰 짐은 이게 전부예요'}).check();
    await p.getByRole('radio',{name:'없어요',exact:true}).check();
    await act('finishPackingInventory');
    assert.equal(await book.count(),0);
    await tap('.review-breakdown');
    await tap('[data-tool=distance]');
    await el('#kmForm input').fill('15'); await tap('#kmForm button');
    await p.locator('#quoteTools').waitFor({state:'hidden'});
    await book.waitFor();
    const amount = Number(await book.getAttribute('data-value'));
    assert(amount > 0 && latest.fixedAmount === amount);
    assert(await el('[data-act=contactSection]').isVisible());
    if(reserve) await book.tap(); else await act('contactSection');
    await p.reload();
    await el('[data-person=name]').fill('가상 이사');
    await el('[data-person=phone]').fill('01000000000');
    await el('[data-required]').check();
    const send = p.waitForRequest(req=>req.url().endsWith('/api/submit'));
    await p.getByRole('button',{name:reserve?'예약 신청하기':'상담 신청하기',exact:true}).tap();
    const payload = (await send).postDataJSON();
    const receipt = await el('.receipt-id span').innerText();
    assert.equal(payload.record.bookingAmount,reserve ? amount : undefined);
    assert((await el('.receipt-status h1').innerText()).includes(reserve?'예약이 접수':'견적 신청서'));
    const staff = await p.request.post(ORIGIN+'/api/staff',{headers:{Origin:ORIGIN},data:{key:readFileSync(STAFF_KEY,'utf8').trim(),id:payload.id}});
    const record = await staff.json();
    assert.equal(record.quote.fixedAmount,amount);
    assert.equal(record.bookingAmount,reserve?amount:undefined);
    if(reserve) {
      const crypto = require('node:crypto');
      for (const override of [{bookingAmount:amount+1},{date:'',dateDeferred:true},{requestNote:'추가 운반 요청'}]) {
        const response = await p.request.post(ORIGIN+'/api/submit',{headers:{Origin:ORIGIN},data:{...payload,id:crypto.randomUUID(),record:{...payload.record,...override}}});
        assert.equal(response.status(),409);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(reserve?'예약':'상담', amount+'만 원', receipt);
  } catch(e) {
    console.error((await p.locator('main').innerText()).slice(-1500), latest?.pendingCosts, latest?.fixedAmount, errors);
    throw e;
  } finally {await p.close();}
}
(async()=>{
  const browser=await require(PW||'playwright')[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {for(const reserve of [true,false]) await journey(browser,reserve);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
