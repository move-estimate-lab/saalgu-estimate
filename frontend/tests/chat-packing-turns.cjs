const {deferTripDetails} = require('./chat-trip-answers.cjs');
const assert = require('node:assert/strict');
const {ORIGIN,PW,WK,CHROME} = process.env;
assert.equal(new URL(ORIGIN).hostname,'127.0.0.1');
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    for (const van of [true,false]) {
      const p=await browser.newPage({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
      p.setDefaultTimeout(5500);
      const errors=[];p.on('pageerror',err=>errors.push(err.message));
      const tap=q=>p.locator(q+':visible').first().tap();
      const act=k=>tap('[data-act='+k+']');
      const turn=k=>p.locator('[data-chat-question='+k+']').waitFor();
      try {
        await p.goto(ORIGIN);
        if(van) {
          await tap('.truck');await act('deferOrigin');await act('pending');
          await tap('[data-act=vanOption][data-value=vehicle]');await act('cargoDone');
          const reply = p.locator('[data-chat-reply=cargo]');
          assert.match(await reply.innerText(), /어떤 짐을 옮기세요[?]\s*나중에 정할게요/);
          await act('addStorage');await turn('storeDate');await tap('#dateValue');
          await tap('[data-tool=day]:enabled');await tap('[data-tool=applyDay]');
          await turn('pickupDate');
          await p.goBack();
          await turn('storeDate');
          const date = p.locator('[data-act=keepStoreDate]:visible,[data-act=storeToday][aria-pressed=true]');
          await date.tap();
          await p.reload();
          await turn('pickupDate');
          assert.match(await reply.innerText(), /나중에 정할게요/);
          await act('pickupLater');await p.locator('#storagePeriod').fill('2주');
          await act('sendTripText');
          await turn('pickupTime'); await act('skipTripText');
          await turn('deliveryTime'); await act('skipTripText');
          await turn('ride'); await tap('[data-act=answerRide][data-value=no]');
        } else {
          await tap('[data-value="11~20평"]');await tap('[data-value=포장이사]');await act('deferDate');
          await act('deferOrigin');await act('pending');await act('confirmChatItems');
          await turn('looseItemStatus');
          assert.match(await p.locator('[data-chat-reply=cargo]').innerText(), /큰 짐은 없어요/);
          assert.equal(await p.locator('.dock-step button:visible').count(),0);await p.getByRole('textbox',{name:'잔짐 예상 박스 수'}).fill('7');
          await p.goBack();await turn('cargo');
          await p.goForward();await turn('looseItemStatus');
          assert.equal(await p.getByRole('textbox',{name:'잔짐 예상 박스 수'}).inputValue(),'7');
          await p.getByRole('button',{name:'없어요',exact:true}).tap();
        }
        const summary=await p.locator('.review-answers').innerText();
        assert(summary.includes(van?'2주':'잔짐 · 없어요'));assert(!summary.includes('7박스'));
        assert.deepEqual(errors,[]);console.log(van?'용달 달력·보관 기간 미정 경로':'큰 짐 없이 잔짐 7박스→뒤로→없음', '견적 확인');
      } catch(e) {console.error(await p.locator('main').innerText(),errors);throw e;}
      finally{await p.close();}
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
