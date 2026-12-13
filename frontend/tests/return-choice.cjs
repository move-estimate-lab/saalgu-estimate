const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN} = process.env;
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    const context=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    context.setDefaultTimeout(5000);
    let p=await context.newPage();
    const tap=q=>p.locator(q+':visible').first().tap();
    const gate=async()=>{
      await p.locator('.draft-choice').waitFor();
      assert.equal(await p.locator('[data-key=size]').count(),0);
    };
    await p.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await tap('[data-act=deferDate]');
    await tap('.address-search-trigger');await p.locator('.address-query input').fill('서울 역삼동');
    await p.reload();
    await p.locator('.address-query input').waitFor();
    await p.goto(ORIGIN);
    await gate();
    await tap('[data-tool=recent]');
    await tap('.address-search-trigger');
    assert.equal(await p.locator('.address-query input').inputValue(),'서울 역삼동');
    p=await context.newPage();
    await p.goto(ORIGIN);
    await gate();
    await tap('[data-act=startFresh]');
    await tap('header .back');
    await gate();
    await tap('[data-act=startFresh]');
    await tap('[data-value="11~20평"]');
    await p.locator('.service-question').waitFor();
    assert.equal(await p.locator('[data-key=type][aria-pressed=true]').count(),0);
    await tap('[data-value=일반이사]');
    await tap('[data-act=deferDate]');
    await tap('.address-search-trigger');
    assert.equal(await p.locator('.address-query input').inputValue(),'');
    await tap('header [data-tool=more]');
    await tap('[data-tool=library]');
    assert.match(await p.locator('.saved-item').first().innerText(),/포장이사/);
  } finally {await browser.close()}
})();
