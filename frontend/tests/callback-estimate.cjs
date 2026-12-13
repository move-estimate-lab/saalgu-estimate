const assert = require('node:assert/strict');
const {PW, CHROME, WK, ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    for (const size of ['11~20평','용달(작은 짐)']) {
      const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(ORIGIN);
      await page.locator(size.startsWith('용달') ? '.truck' : '[data-value="11~20평"]').first().click();
      await page.locator('header [data-act=call]').click();
      const panel = page.locator('dialog.callback');
      await panel.locator('[data-person=name]').fill('가상 손님');
      await panel.locator('[data-person=phone]').fill('01000000000');
      await panel.locator('[data-call=contactTime]').fill('저녁');
      assert.equal(await panel.locator('[data-address],[data-call^=lift],[data-call^=way]').count(),0);
      await panel.getByRole('button',{name:'이사 정보 확인'}).click();
      await page.locator('main .review-answers').waitFor();
      await page.locator('main [data-act=edit2]').click();
      await page.locator('[data-act=manualAddress]:visible').first().click();
      await page.locator('#manual').fill('서울 역삼동');
      await page.locator('[data-act=useManual]:visible').click();
      const next = page.locator('.dock-step button:visible');
      await next.waitFor();
      if (await page.locator('.unit-entry input:visible').count()) await next.click();
      if (await page.locator('#floorValue:visible').count()) {
        await page.locator('#floorValue').fill('2');
        await next.click();
      }
      if (await page.locator('[data-act=stairsOnly]:visible').count()) await page.locator('[data-act=stairsOnly]:visible').click();
      if (await page.locator('#finish:visible').count()) await next.click();
      await page.locator('.review-answers').waitFor();
      assert.match(await page.locator('.review-answers').innerText(),/서울 역삼동/);
      await page.getByRole('button',{name:'전화 요청 계속'}).click();
      await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('[data-person=name]').inputValue(),'가상 손님');
      assert.equal(await panel.locator('[data-call=contactTime]').inputValue(),'저녁');
      await panel.locator('[data-required]').check();
      const request = page.waitForRequest(r => r.url().endsWith('/api/submit'));
      await panel.locator('[data-act=request]').click();
      const {record} = (await request).postDataJSON();
      assert.equal(record.a0,'서울 역삼동');
      assert.equal(record.phone,'01000000000');
      await page.locator('.receipt-sheet').waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS', size, 'callback → shared estimate → address edit → callback → receipt');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
