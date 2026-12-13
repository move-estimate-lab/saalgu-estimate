const assert = require('node:assert/strict');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function check(browser) {
  const page = await browser.newPage({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(4500);
  const current = id => page.locator('[data-chat-question="'+id+'"]');
  const act = command => page.locator('[data-act="'+command+'"]:visible').first().tap();
  async function past(name) {
    const button = page.locator('ol').getByRole('button',{name:name+' 수정',exact:true});
    assert.equal(await button.count(), 1, name);
    await button.tap();
  }
  try {
    await page.goto(ORIGIN);
    await current('size').locator('[data-value="11~20평"]').tap();
    await current('scope').locator('[data-value=일반이사]').tap();
    await act('deferDate');
    for (const [index, street] of ['서울 마포구 월드컵로 120','서울 서대문구 연희로 48'].entries()) {
      await current('address'+index).locator('#chatStreet').fill(street);
      await act('sendChatStreet');
      await current('unit'+index).locator('[data-unit-address]').fill('302호');
      await page.getByRole('button',{name:'상세주소 보내기',exact:true}).tap();
      await act('showCarry'); await act('liftRide');
      const helpers=current('help'+index);
      assert.equal(await helpers.locator('input,textarea').count(),0);
      assert.equal(await page.locator('.dock-step button:visible').count(),0);
      await helpers.getByRole('button',{name:'1명',exact:true}).tap();
      const note=current('note'+index);
      await note.waitFor();
      assert.equal(await note.locator('[data-act=answerStopChoice]').count(),0);
      assert.equal(await page.locator('.dock-step button:visible').count(),0);
      if (!index) {
        await note.locator('#chatStopNote').fill('경비실에 연락');
        await page.reload();
        assert.equal(await note.locator('#chatStopNote').inputValue(),'경비실에 연락');
        await past('출발지 운반 인원');
        await page.locator('dialog[open]').getByRole('button',{name:'2명 이상',exact:true}).tap();
        await page.locator('dialog[open]').waitFor({state:'hidden'});
        await note.waitFor();
        assert.equal(await note.locator('#chatStopNote').inputValue(),'경비실에 연락');
        await note.locator('#chatStopNote').press('Enter');
        await current('address1').waitFor();
        await past('출발지 운반 메모');
        await page.locator('#editStopNote').fill('경비실에서 연락');
        await page.locator('#editStopNote').press('Enter');
        await page.locator('dialog[open]').waitFor({state:'hidden'});
        await page.goBack();
        assert.equal(await note.locator('#chatStopNote').inputValue(),'경비실에서 연락');
        await page.goForward();
        await current('address1').waitFor();
      } else {
        await note.locator('#chatStopNote').fill('작성 중인 도착지 메모');
        await past('출발지 운반 메모');
        await page.locator('#editStopNote').fill('취소할 내용');
        await page.goBack();
        await page.locator('dialog[open]').waitFor({state:'hidden'});
        await note.waitFor();
        await past('출발지 운반 메모');
        assert.equal(await page.locator('#editStopNote').inputValue(),'경비실에서 연락');
        await page.locator('#editStopNote').fill('경비실에서 열쇠 수령');
        await page.locator('#editStopNote').press('Enter');
        await page.locator('dialog[open]').waitFor({state:'hidden'});
        await note.waitFor();
        assert.equal(await note.locator('#chatStopNote').inputValue(),'작성 중인 도착지 메모');
        assert.equal(await note.locator('[data-act=skipStopNote]').count(),0);
        // Editing an older bubble returns there first. Continue the draft
        // with the visible dock action before simulating a keyboard.
        await tapCurrentQuestion(page);
        assert(await note.locator('#chatStopNote').evaluate(el=>el===document.activeElement));
        // Leave only the space above a phone keyboard. Locator.tap() would
        // auto-scroll a clipped answer and hide the regression.
        await page.setViewportSize({width:320,height:265});
        await page.waitForFunction(() => document.activeElement?.id === 'chatStopNote' &&
          document.querySelector('#chatStopNote').getBoundingClientRect().bottom <=
            document.querySelector('.quote-dock').getBoundingClientRect().top);
        async function tapOnScreen(control) {
          const target = await control.evaluate(el => {
            const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            return { x, y, hit: el.contains(document.elementFromPoint(x, y)) };
          });
          assert(target.hit, 'reply obscured ' + JSON.stringify(target));
          await page.touchscreen.tap(target.x,target.y);
        }
        await tapOnScreen(note.getByRole('button',{name:'운반 메모 지우기'}));
        assert.equal(await note.locator('#chatStopNote').inputValue(),'');
        assert(await note.locator('#chatStopNote').evaluate(el=>el===document.activeElement));
        await tapOnScreen(note.getByRole('button',{name:'전할 말 없어요'}));
        await current('cargo').waitFor();
        await page.setViewportSize({width:390,height:800});
      }
    }
    await current('cargo').waitFor();
    await act('finishPackingInventory');
    const review=await page.locator('.review-answers').innerText();
    assert.match(review,/경비실에서 열쇠 수령/);
    assert.match(review,/2명 이상/);
    assert(!review.includes('작성 중인 도착지 메모'));
    assert.deepEqual(errors,[]);
  } catch(error) { console.error(await page.locator('main').innerText(), await page.locator('dialog[open]').allTextContents(), errors); throw error; } finally { await page.close(); }
}
(async()=>{
  const browser = await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try { await check(browser); console.log('인원과 메모 별도 답변, 이전 답 수정·취소, 작성 중 메모와 양쪽 값 보존'); }
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
