// Two separate sessions, authenticated staff, ephemeral records only. Never submit an estimate.
const { readFileSync, mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, STAFF_KEY, SHOTS } = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));
const { addCargo } = require('./add-cargo.cjs');

async function staffLogin(page) {
  await page.goto(ORIGIN + '/?staff');
  await page.locator('#staffLogin input').fill(readFileSync(STAFF_KEY, 'utf8').trim());
  await page.locator('#staffLogin button').click();
  await page.locator('#code').waitFor();
}

async function check(browser) {
  const customer = await browser.newPage({ viewport:{ width:390,height:800 },isMobile:true,hasTouch:true });
  const staff = await browser.newPage({ viewport:{ width:1140,height:800 } });
  const errors = [], issued = [];
  for (const page of [customer,staff]) {
    page.setDefaultTimeout(6500);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*',route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname === '/api/submit') { errors.push('unexpected submission'); return route.abort(); }
      if (url.pathname === '/api/dial-issue') issued.push(request.postDataJSON().conditions);
      return route.continue();
    });
  }
  async function shot(page, label) {
    if (!SHOTS) return;
    mkdirSync(SHOTS,{recursive:true});
    await page.waitForTimeout(250);
    await page.screenshot({path:SHOTS+'/'+label+'.png',scale:'css',maskColor:'#e9eaef',
      mask:[page.locator('.ticket strong, #code')]});
  }
  const tap = name => customer.locator('[data-act="'+name+'"]:visible').first().tap();
  const show = () => customer.locator('.ticket strong').waitFor();
  const readCode = async () => (await customer.locator('.ticket strong').innerText()).replace(/\s/g,'');
  const search = async code => {
    await staff.locator('#code').fill(code);
    await staff.locator('#lookupTicket [type=submit]').click();
  };
  try {
    await customer.goto(ORIGIN);
    await customer.locator('[data-value="11~20평"]').tap();
    await customer.locator('[data-value=포장이사]').tap();
    await tap('deferDate'); await tap('deferOrigin'); await tap('pending');
    await addCargo(customer, '책상');
    await tap('confirmChatItems');
    await customer.getByRole('button',{name:'큰 짐은 이게 전부예요'}).tap();
    const count = customer.getByRole('textbox',{name:'잔짐 예상 박스 수'});
    await count.fill('4'); await tap('quickDial');
    await tap('shareDial');
    await customer.locator('#shareDial[aria-invalid=true]').waitFor();
    assert.equal(issued.length,0);
    await customer.locator('#shareDial').check();
    await customer.locator('.dial-summary summary').tap();
    await shot(customer,'dial-preview');
    await tap('shareDial'); await show();
    const first = await readCode();
    assert.equal(issued.length,1);
    assert(issued[0].looseBoxCount === 4);
    assert(!['name','phone','photos','quote','contactTime','consents'].some(key=>key in issued[0]));
    await shot(customer,'dial-issued');
    await staffLogin(staff); await search(first);
    await staff.getByText('고객이 전달한 내용').waitFor();
    const result = staff.locator('#deskResult');
    assert.match(await result.innerText(), /약 4박스/);
    assert.equal((await result.innerText()).match(/책상 1개/g)?.length, 1);
    await shot(staff,'dial-staff');
    await staff.setViewportSize({width:320,height:720});
    assert(await staff.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    await shot(staff,'dial-staff-mobile');
    await customer.locator('dialog[open] .sheet-close').tap();
    await customer.locator('dialog[open]').waitFor({state:'hidden'}); await count.fill('0');
    assert.equal(await count.inputValue(),'0');
    await tap('quickDial'); await show();
    await customer.getByText('수정한 내용으로 다시 공유').tap();
    assert.equal(await customer.locator('#shareDial').isChecked(),false);
    await customer.locator('#shareDial').check(); await tap('shareDial');
    await customer.waitForFunction(before=>document.querySelector('.ticket strong')?.innerText.replace(/\s/g,'')!==before,first);
    const next = await readCode();
    assert.notEqual(next, first);
    await staff.getByText(/번호가 맞는지/).waitFor();
    await search(next); await staff.getByText('고객이 전달한 내용').waitFor();
    assert.match(await result.innerText(), /잔짐 · 없어요/);
    assert.doesNotMatch(await result.innerText(), /약 4박스/);
    await customer.reload();await show();
    assert.equal(await readCode(),next);
    await tap('revoke'); await customer.locator('.ticket').waitFor({state:'hidden'});
    await staff.getByText(/번호가 맞는지/).waitFor();
    assert.doesNotMatch(await result.innerText(), /책상/);
    await staff.locator('[data-tool=logout]').click(); await staff.locator('#staffLogin').waitFor();
    await staff.goto(ORIGIN+'/?desk=1'); await staff.locator('#staffLogin').waitFor();
    assert.equal(await staff.locator('#code').count(),0);
    await customer.locator('dialog[open] .sheet-close').tap();
    await customer.locator('dialog[open]').waitFor({state:'hidden'});
    await count.press('Enter');
    await customer.locator('.review-answers').waitFor();
    assert.match(await customer.locator('.review-answers').innerText(), /잔짐 · 없어요/);
    assert.deepEqual(errors,[]);
    console.log('독립 세션 상담번호 공유, 동의 전 무전송, 재발급, 폐기, 직원 잠금, 0박스 견적 통과');
  } catch(e) {
    await shot(customer,'dial-error'); await shot(staff,'staff-error');
    throw e;
  } finally { await customer.close();await staff.close(); }
}

if(require.main === module) (async()=>{
  const browser=await require(PW || 'playwright')[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={staffLogin};
