const assert = require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN}=process.env;
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK || CHROME});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    let release, seen;
    const gate=new Promise(resolve=>{release=resolve;});
    const requested=new Promise(resolve=>{seen=resolve;});
    await page.route('**/api/preview',async route=>{
      const {conditions}=route.request().postDataJSON();
      assert(!('name' in conditions || 'phone' in conditions || 'photos' in conditions));
      const res=await route.fetch(), body=await res.json();
      if(conditions.type==='포장이사') {
        seen();
        await gate;
        body.quote.low = 333;body.quote.high = 444;
      }
      if(conditions.type==='보관이사') {body.quote.low=555;body.quote.high=666;}
      await route.fulfill({response:res,json:body});
    });
    await page.goto(ORIGIN);
    const tap=s=>page.locator(s+':visible').first().click();
    await tap('[data-value="11~20평"]');await tap('[data-key=type][data-value="포장이사"]');
    await requested;await tap('[data-act=addStorage]');
    const amount=page.locator('.dock-open');
    await page.waitForFunction(()=>document.querySelector('.dock-open')?.innerText.includes('555~666'));
    release();await page.waitForLoadState('networkidle');
    assert.match(await amount.innerText(),/555~666/);
    await page.unroute('**/api/preview');
    let attempts = 0;
    await page.route('**/api/preview', async route => {
      attempts++;
      if (attempts === 1) return route.fulfill({status:503,body:'{}'});
      return route.continue();
    });
    await page.locator('[data-field=storagePeriod]').fill('2주');
    const retry = page.locator('.quote-dock [data-retry-quote=page]');
    await retry.waitFor();
    await retry.click();
    await retry.waitFor({state:'hidden'});
    await page.waitForLoadState('networkidle');
    assert.equal(attempts,2);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
