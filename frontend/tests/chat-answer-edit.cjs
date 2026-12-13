const { openCargo, finishCargo } = require('./add-cargo.cjs');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
const {deferTripDetails} = require('./chat-trip-answers.cjs');
const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {join} = require('node:path');
const {addCargo} = require('./add-cargo.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {ORIGIN, PW, WK, CHROME, SHOTS} = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function run(browser, van) {
  const page = await browser.newPage({viewport:{width:390,height:800}, isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const tap = selector => page.locator(selector+':visible').first().tap();
  const act = action => tap('[data-act="'+action+'"]');
  async function editButton(name) {
    const button = page.locator('ol').getByRole('button',{name:name+' 수정',exact:true});
    assert.equal(await button.count(), 1, name);
    return button;
  }
  const edit = async name => (await editButton(name)).tap();
  const shot = async label => {
    if (SHOTS) await page.screenshot({path:join(SHOTS,(van?'용달':'포장')+'-'+label+'.png'),scale:'css'});
  };
  const answer = async (name, value) => {
    const button = await editButton(name);
    assert((await button.locator('xpath=ancestor::li[1]').innerText()).includes(value));
  };
  async function resume(id) {
    const current = page.locator('[data-chat-question="'+id+'"]');
    await current.waitFor();
    await page.waitForFunction(() => ['chat-question','chatStreet'].includes(document.activeElement?.id) || document.activeElement?.hasAttribute('data-chat-edit'));
    if (await page.locator('[data-chat-edit]:focus').count()) {
      const rect = await current.locator('#chat-question').boundingBox();
      if (rect.y + rect.height > 720) await tapCurrentQuestion(page);
    }
    const box = await current.locator('#chat-question').boundingBox();
    assert(box.y >= 0 && box.y + box.height < 730, JSON.stringify(box));
  }
  try {
    await page.goto(ORIGIN+'/');
    await tap(van?'.truck':'[data-value="11~20평"]');
    if (!van) {
      await edit('집 크기'); await page.locator('dialog[open] [data-value="21~45평"]').tap();
      await resume('scope'); await answer('집 크기','21~45평'); await shot('평수복귀');
      await edit('집 크기'); await page.locator('dialog[open] .truck').tap();
      await page.locator('[data-chat-question=address0]').waitFor();
      await edit('집 크기'); await page.locator('dialog[open] [data-value="21~45평"]').tap();
      await resume('scope');
      await tap('[data-value=포장이사]');
      if (await page.locator('[data-chat-question=kitchen]').isVisible()) await tap('[data-key=staff][data-value="필요해요"]');
      await act('deferDate');
    }
    if (!van) {
      await edit('주방 짐·옷 포장'); await page.locator('dialog[open] [data-value="필요 없어요"]').tap();
      await resume('address0'); await answer('주방 짐·옷 포장','직접 포장');
    }
    await page.locator('#chatStreet').fill('서울 가상길 10'); await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('201호');
    if (van) await act('continueVanAddress');
    else {
      await page.getByRole('button',{name:'상세주소 보내기',exact:true}).tap();
      await act('showCarry'); await act('liftRide'); await continueCarryDetails(page);
    }
    await page.locator('#chatStreet').fill('가상 도착지 작성 중');
    await edit('출발지 상세주소'); await page.locator('#unitDetail').fill('901호'); await page.goBack();
    await resume('address1'); assert.equal(await page.locator('#chatStreet').inputValue(),'가상 도착지 작성 중'); await answer('출발지 상세주소','201호');
    await edit('출발지 상세주소'); await page.locator('#unitDetail').fill('202호'); await act('saveUnit'); await resume('address1');
    const sheet = page.locator('dialog[data-estimate-sheet][open]');
    const street = sheet.getByRole('textbox',{name:'주소 직접 입력'});
    const bar = () => page.locator('.question-progress .on').count();
    const progress = await bar();
    await edit('출발지 주소');
    assert.equal(await street.inputValue(),'서울 가상길 10');
    assert.equal(await page.locator('[data-chat-question=address1]').count(),1);
    assert.equal(await bar(),progress);
    await street.fill('취소할 주소');
    await page.goBack();
    await resume('address1'); await answer('출발지 주소','가상길 10'); await answer('출발지 상세주소','202호');
    await edit('출발지 주소'); await street.fill('서울 가상길 22');
    await sheet.getByRole('button',{name:'주소 저장'}).tap();
    await resume('address1'); await answer('출발지 주소','가상길 22');
    assert.equal(await page.locator('ol').getByRole('button',{name:'출발지 상세주소 수정'}).count(),0);
    assert.equal(await page.locator('ol').getByRole('button',{name:'출발지 층수 수정'}).count(),0);
    assert.equal(await page.locator('#chatStreet').inputValue(),'가상 도착지 작성 중'); await shot('주소복귀');
    await page.locator('#chatStreet').fill('서울 가상로 48'); await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('503호');
    if(van) {
      await act('continueVanAddress');
      const destination = page.getByRole('region',{name:'이동 경로'}).getByRole('button',{name:'도착지 주소 수정'});
      await destination.tap(); await page.goBack(); await sheet.waitFor({state:'hidden'}); await destination.waitFor();
      await destination.tap(); await sheet.getByRole('textbox',{name:/상세주소/}).fill('505호'); await sheet.getByRole('button',{name:'주소 저장'}).tap(); await sheet.waitFor({state:'hidden'});
      await destination.waitFor(); assert((await destination.innerText()).includes('505호'));
      await tap('[data-act=vanOption][data-value=vehicle]');
      assert.equal(await page.locator('ol').getByRole('button',{name:'도착지 층수 수정'}).count(),0);
      await openCargo(page);
    await addCargo(page,'책상'); await finishCargo(page);
      await edit('이사 방식'); await page.locator('dialog[open] [data-act=vanOption][data-value=vehicle]').tap(); await resume('schedule');
      await edit('짐 목록'); await page.locator('#quoteTools[open]').waitFor(); await page.keyboard.press('Escape'); await resume('schedule');
      await edit('짐 목록'); await page.locator('#quoteTools[open]').waitFor(); await page.getByRole('button',{name:'목록 반영하기'}).tap(); await resume('schedule');
      await edit('도착지 상세주소'); await page.locator('#unitDetail').fill('506호'); await act('saveUnit'); await resume('schedule');
      await answer('짐 목록','책상'); await answer('도착지 상세주소','506호');
      await act('continueTrip'); await deferTripDetails(page); await page.locator('.review-answers').waitFor();
    } else {
      await page.getByRole('button',{name:'상세주소 보내기',exact:true}).tap(); await act('showCarry'); await act('liftRide'); await continueCarryDetails(page);
      await edit('도착지 상세주소'); await page.locator('#unitDetail').fill('505호'); await act('saveUnit'); await resume('cargo');
      await edit('도착지 주소');
      assert.equal(await street.inputValue(),'서울 가상로 48');
      await sheet.getByRole('button',{name:'주소 저장'}).tap(); await resume('cargo');
      await answer('이사 일정','아직 미정이에요'); await answer('도착지 상세주소','505호');
      await act('finishPackingInventory'); await page.locator('.review-answers').waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log(van?'용달':'포장','주소·상세주소 수정/취소/뒤로/재진입, 작성 중 주소와 관련 없는 답 유지, 견적표 도달');
  } catch(error) {
    console.error(van?'van':'packing',await page.locator('main').innerText().catch(()=>''),await page.locator('dialog[open]').allTextContents(),errors);
    throw error;
  } finally {await page.close();}
}
(async()=>{
  if(SHOTS) mkdirSync(SHOTS,{recursive:true});
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {for(const van of [false,true]) await run(browser,van);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
