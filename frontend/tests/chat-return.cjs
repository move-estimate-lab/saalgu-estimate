// An unsubmitted answer belongs to the local draft, never the server estimate.
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
const { mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const { settledPosition } = require('./support/settled-position.cjs');
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));
async function exercise(browser, van) {
  const ctx = await browser.newContext({ viewport:{width:390,height:800}, isMobile:true,hasTouch:true });
  const key = van?'van':'pack';
  const draftStreet = '작성 중인 도로명';
  const errors=[];
  let page;
  ctx.setDefaultTimeout(6000);
  await ctx.route('**/*', r=>{
    const req=r.request(), url=new URL(req.url());
    if (url.origin !== ORIGIN) return r.abort();
    if (['/api/submit','/api/dial-issue'].includes(url.pathname) || req.postData()?.includes(draftStreet)) {
      errors.push(url.pathname);return r.abort();
    }
    return r.continue();
  });
  async function open() {
    page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(ORIGIN);
  }
  async function shot(name) {
    if (!SHOTS) return;
    mkdirSync(SHOTS,{recursive:true});
    await page.waitForTimeout(200);
    await page.screenshot({path:SHOTS+'/'+key+'-'+name+'.png',scale:'css'});
  }
  const act = a => page.locator('[data-act="'+a+'"]:visible').first().tap();
  const tool = a => page.locator('[data-tool="'+a+'"]:visible').first().tap();
  async function recent() {
    await page.close(); await open();
    await page.locator('[data-tool=recent]').waitFor();
  }
  try {
    await open();
    if (van) await page.locator('.truck').tap();
    else {await act('unknown');await page.locator('[data-value=포장이사]').tap();await act('deferDate');}
    await page.locator('#chatStreet').fill(draftStreet);
    // Do not depend on a last save during pagehide.
    assert(await page.evaluate(value => Object.keys(localStorage).some(key => key.startsWith('saalgu.recent.') &&
      JSON.parse(localStorage.getItem(key)).chatStreet===value), draftStreet));
    await act('quickDial');
    const sheet=page.locator('dialog[open]');
    await sheet.locator('#shareDial').waitFor();
    assert(!(await sheet.textContent()).includes(draftStreet));
    await recent();
    await shot('resume');
    assert.equal((await page.locator('[data-tool=recent]').innerText()).trim(),'이어서 작성하기');
    await tool('recent');
    assert.equal(await page.locator('#chatStreet').inputValue(),draftStreet);
    await shot('typed');
    await page.locator('#chatStreet').fill('서울 마포구 월드컵로 120'); await act('sendChatStreet');
    await page.locator('[data-unit-address]').fill('201호');
    await page.locator('[data-unit-address]').press('Enter');
    if (!van) {
      await act('showCarry');await act('liftRide');
      await page.locator('#chatStopNote').fill('후문에서 만나요');
      await recent();await tool('recent');
      assert.equal(await page.locator('#chatStopNote').inputValue(),'후문에서 만나요');
      await act('sendStopNote');
    }
    await act('pending');
    if(van) {
      await page.locator('[data-act=vanOption][data-value=vehicle]').tap();await act('cargoDone');
      await act('continueTrip');
      await page.locator('#pickupTime').fill('저녁 6시');
      await recent(); await tool('recent');
      assert.equal(await page.locator('#pickupTime').inputValue(),'저녁 6시');
      await act('sendTripText');
      await page.locator('[data-act=answerRide][data-value=no]').tap();
    } else {
      await act('confirmChatItems'); await page.getByRole('button',{name:'없어요',exact:true}).tap();
    }
    const record=async()=> (await page.locator('.review-answers').innerText()).replace(/\s+/g,' ');
    const review=await record();
    assert.match(review,/201호/);
    assert(review.includes(van?'저녁 6시':'후문에서 만나요'));
    const direct=page.getByRole('button',{name:'이 기기에 저장',exact:true});
    await direct.waitFor();
    if(van) {
      // No expansion or secondary screen, including a denied write and retry.
      const y=async()=> (await page.locator('.review-answers .summary-row').first().boundingBox()).y;
      await settledPosition(page.locator('#reviewPrice'));
      const before=await y();
      await page.evaluate(()=>{
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value) {
          if(key!=='saalgu.plans.1') return set.call(this,key,value);
          Storage.prototype.setItem=set;
          throw new DOMException('테스트', 'QuotaExceededError');
        };
      });
      await direct.tap();
      await page.getByText(/저장하지 못했어요/).waitFor();
      assert.equal(await record().then(text=>text.includes('저장함')),false);
      await direct.tap();
      const library=page.locator('.review-answers [data-tool=savedLibrary]');
      await library.waitFor();
      assert(Math.abs(before-await y())<=1);
      assert.equal(await page.locator('dialog[open]').count(),0);
      await shot('saved');
      await library.tap();
      await page.locator('dialog[open] .saved-item').first().waitFor();
    } else {
      await page.locator('.review-pricing [data-tool=quote]').first().tap();
      await page.locator('#quoteTools [data-tool=savePlan]').tap();
      await page.locator('.saved-status').waitFor(); await shot('saved');
    }
    await recent();
    await shot('recent');
    assert.equal((await page.locator('[data-tool=recent]').innerText()).trim(),'견적 다시 보기');
    await tool('savedLibrary');
    await page.locator('dialog[open] .saved-item').first().waitFor();
    await shot('library'); await page.goBack(); await page.locator('dialog[open]').waitFor({state:'hidden'});
    await tool('recent');
    assert.equal(await record(),review.replace('이 기기에 저장','저장함'));
    await shot('reopened');
    const price = await page.locator('#reviewPrice').boundingBox();
    assert(price.y >= 58 && price.y < 220,JSON.stringify(price));
    assert.deepEqual(errors,[]);
    console.log(key,'new tab, unfinished input, consent sheet, resume, save, library, review passed');
  } catch(e) {
    await shot('error');console.error(key,errors,(await page.locator('main').innerText()).slice(-200));throw e;
  } finally {await ctx.close();}
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {for (const van of [false,true])await exercise(browser,van);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
