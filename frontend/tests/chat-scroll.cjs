const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
// A completed answer is a real part of the scrollback, not a second form.
const assert = require('node:assert/strict');
const { settledPosition } = require('./support/settled-position.cjs');
const { mkdirSync } = require('node:fs');
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function exercise(browser, width, height) {
  const page = await browser.newPage({ viewport:{width,height}, isMobile:true, hasTouch:true });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/submit', route => { errors.push('unexpected submit'); return route.abort(); });
  const act = name => page.locator('[data-act="'+name+'"]:visible').first().tap();
  const jump = page.locator('[data-chat-history]');
  const street = page.locator('#chatStreet');
  const editSize = page.getByRole('button',{name:'집 크기 수정',exact:true});
  const shot = async label => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, {recursive:true});
    await page.waitForTimeout(190);
    await page.screenshot({ path: SHOTS+'/'+width+'-'+label+'.png', scale:'css' });
  };
  const expectCurrent = async () => {
    await page.locator('[data-chat-question=address1]').waitFor();
    await jump.waitFor({state:'hidden'});
    await page.waitForFunction(() => {
      const el = document.getElementById('chatStreet');
      const rect = el.getBoundingClientRect();
      return rect.top > document.querySelector('.question-progress').getBoundingClientRect().bottom
        && el === document.elementFromPoint(rect.x+10, rect.y+10);
    });
    assert.equal(await street.inputValue(),'도착지 작성 중');
    assert.equal(await page.locator('main :is(input:not([type=hidden]),textarea):visible').count(),1);
    assert.equal(await page.locator('[data-chat-reply=address0]').count(),1);
    assert.equal(await page.locator('main [data-chat-question]').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  const readPast = async () => {
    const y=await page.evaluate(()=>scrollY);
    // Playwright does not dispatch wheel events in mobile WebKit.
    if (WK) {
      await page.locator('header [data-tool=more]').focus();
      await page.keyboard.press('Home');
    } else {
      await page.mouse.move(width/2,height/2);
      await page.mouse.wheel(0,-y+14);
    }
    if (WK) await page.waitForFunction(()=>scrollY === 0);
    else await page.waitForFunction(()=>scrollY < 24);
    await jump.waitFor();
    assert((await editSize.boundingBox()).y >= (await page.locator('header').boundingBox()).height);
  };
  const review = async () => {
    await page.waitForFunction(() => {
      const price = document.querySelector('#reviewPrice')?.getBoundingClientRect();
      return price && price.top >= 60 && price.bottom < 230;
    });
    await jump.waitFor({state:'hidden'});
  };
  try {
    await page.goto(ORIGIN);
    await page.locator('[data-value="11~20평"]').tap();
    await page.locator('[data-value=포장이사]').tap();
    assert.equal(await page.locator('header [data-act=back]').count(),0);
    await act('deferDate'); await street.fill('서울 마포구 월드컵로 120'); await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('201호'); await page.locator('[data-unit-address]').press('Enter');
    await act('showCarry'); await act('liftRide'); await act('skipStopNote');
    await street.fill('도착지 작성 중');
    await expectCurrent(); await settledPosition(street); await shot('current');
    const original = await page.evaluate(()=>scrollY);
    assert(original>0);
    await readPast();
    await shot('scrollback');
    await tapCurrentQuestion(page); await expectCurrent();
    await page.waitForTimeout(220);
    const returned = await page.evaluate(()=>scrollY);
    assert(Math.abs(original - returned) <= 1, JSON.stringify({original,returned}));
    await readPast();
    let remembered = (await editSize.boundingBox()).y;
    await editSize.tap(); await page.locator('dialog[open] [data-value="21~45평"]').tap();
    const expectAnchor = async () => {
      await page.locator('dialog[open]').waitFor({state:'hidden'});
      await page.waitForFunction(()=>document.activeElement?.dataset?.chatEdit === 'edit0');
      await jump.waitFor();
      const top = (await editSize.boundingBox()).y;
      assert(Math.abs(remembered-top) <= 2, JSON.stringify({remembered,top}));
      assert.equal(await street.inputValue(),'도착지 작성 중');
    };
    await expectAnchor();
    await shot('anchor');
    await tapCurrentQuestion(page);
    await expectCurrent();
    assert.equal(await page.evaluate(()=>document.activeElement?.id),'chatStreet');
    assert.match(await page.locator('[data-chat-reply=size]').innerText(),/21~45평/);
    await shot('edited');
    await readPast();
    remembered = (await editSize.boundingBox()).y;
    await editSize.tap(); await page.locator('dialog[open]').waitFor();
    await page.goBack(); await page.locator('dialog[open]').waitFor({state:'hidden'});
    await expectAnchor();
    await tapCurrentQuestion(page); await expectCurrent(); assert.match(await page.locator('[data-chat-reply=size]').innerText(),/21~45평/);
    await page.reload(); await expectCurrent();
    await street.fill('서울 서대문구 연희로 48'); await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('503호');await page.locator('[data-unit-address]').press('Enter');
    await act('showCarry'); await act('liftRide'); await act('skipStopNote');
    await act('confirmChatItems');
    const count = page.getByRole('textbox',{name:'잔짐 예상 박스 수'});
    for (const value of ['4','0','','0']) {
      await count.fill(value);
      assert.equal(await page.locator('[data-act=finishPackingInventory]').isDisabled(),value==='');
      assert.equal(await count.inputValue(), value);
      assert(await count.evaluate(el=>document.activeElement===el));
    }
    await shot('zero');
    await act('finishPackingInventory');
    const result=await page.locator('.review-answers').innerText();
    assert.match(result,/잔짐 · 없어요/);
    for (const value of ['21~45평','201호','503호']) assert(result.includes(value),value);
    await review(); await settledPosition(page.locator('#reviewPrice')); await shot('review');
    await readPast(); await shot('review-scrollback');
    await editSize.tap(); await page.locator('dialog[open] [data-value="11~20평"]').tap();
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    await jump.waitFor();
    assert.equal((await jump.innerText()).trim(), '견적서 보기');
    assert((await editSize.boundingBox()).y < 205);
    assert.match(await page.locator('.review-answers').innerText(),/11~20평/);
    await tapCurrentQuestion(page); await review();
    assert.deepEqual(errors,[]);
    console.log(width,'scroll, edit, cancel, resume, zero OK',original,'px scrollback');
  } catch (error) {
    await shot('failure');
    console.error(width, await page.evaluate(()=>[scrollY,document.activeElement?.id,document.querySelector('[data-chat-question]')?.dataset.chatQuestion]),errors);
    throw error;
  } finally {await page.close();}
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {await exercise(browser,390,800); await exercise(browser,320,640);}
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
