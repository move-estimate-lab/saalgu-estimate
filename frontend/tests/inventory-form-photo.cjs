const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    for (const width of [320,390]) {
      const page = await browser.newPage({viewport:{width,height:740},isMobile:true,hasTouch:true});
      page.setDefaultTimeout(5000);
      const tap = selector => page.locator(selector + ':visible').first().tap();
      await page.goto(ORIGIN);
      for (const selector of ['[data-value="11~20평"]','[data-value=포장이사]','.dock-amount','[data-tool=inventory]'])
        await tap(selector);
      const form = page.locator('#addItem');
      const family = form.getByRole('button',{name:/^품목,/});
      const sheet = page.locator('#choiceSheet');
      const option = name => sheet.getByRole('button',{name,exact:true});
      await family.tap();
      await option('가전').tap();
      await sheet.getByRole('searchbox').fill('세탁기');
      await option('세탁기').tap();
      await option('드럼세탁기').tap();
      await option('16kg').tap();
      const count = sheet.getByRole('spinbutton',{name:'수량'});
      const position = async () => count.evaluate(input => [
        input, input.closest('.choice-apply').querySelector('.go'),
      ].map(element => Math.round(element.getBoundingClientRect().top)));
      const original = await position();
      await count.fill('0');
      const issue = sheet.getByRole('alert');
      await issue.waitFor();
      assert.equal(await count.getAttribute('aria-describedby'), await issue.getAttribute('id'));
      assert.deepEqual(await position(), original);
      assert(await option('담기').isDisabled());
      await count.fill('200');
      assert.deepEqual(await position(), original);
      assert(await option('담기').isDisabled());
      await count.fill('1');
      await issue.waitFor({state:'hidden'});
      assert.deepEqual(await position(), original);
      await option('수량 늘리기').tap();
      await option('담기').tap();
      await sheet.waitFor({state:'hidden'});
      assert.equal(await page.locator('.item-row select').inputValue(),'드럼세탁기(16kg)');
      assert.equal(await page.locator('.item-count').inputValue(),'2');
      await family.tap();
      await sheet.getByRole('searchbox').fill('드럼 16kg');
      await sheet.getByRole('button',{name:/세탁기.*드럼.*16kg/}).first().tap();
      assert.equal(await count.inputValue(),'1');
      await count.fill('4');
      await option('닫기').tap();
      await sheet.waitFor({state:'hidden'});
      assert.equal(await page.locator('.item-count').inputValue(),'2');
      await family.tap();
      await sheet.getByRole('searchbox').fill('드럼 16kg');
      await sheet.getByRole('button',{name:/세탁기.*드럼.*16kg/}).first().tap();
      await option('담기').tap();
      await sheet.waitFor({state:'hidden'});
      assert.equal(await page.locator('.item-count').inputValue(),'3');
      const photo = page.locator('.photo-access > summary');
      await photo.scrollIntoViewIfNeeded();
      const sample = () => page.evaluate(() =>
        ['.photo-access > summary','.tool-head','.inventory-total','.quick-items'].map(sel =>
          document.querySelector(sel).getBoundingClientRect().top));
      const initial = await sample();
      async function animate() {
        const samples = await page.evaluate(async () => {
          const frames = [];
          const start = performance.now();
          const section = document.querySelector('.photo-access');
          section.querySelector('summary').click();
          while (performance.now()-start < 420) {
            frames.push(section.getBoundingClientRect().height);
            await new Promise(requestAnimationFrame);
          }
          return frames;
        });
        assert(new Set(samples.map(Math.round)).size > 3);
        return samples;
      }
      await animate();
      const opened = await sample();
      for (let i=0;i<3;i++) assert(Math.abs(initial[i]-opened[i])<=2,initial+' -> '+opened);
      if (WK) {
        const picker = page.waitForEvent('filechooser');
        await tap('#photoInput');
        await picker;
        await page.locator('#photoInput').dispatchEvent('cancel',{bubbles:true});
      } else {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Page.setInterceptFileChooserDialog',{enabled:true,cancel:true});
        await page.locator('#photoInput').evaluate(input => input.addEventListener('cancel', event => {
          input.dataset.nativeCancel = String(event.isTrusted);
        },{once:true}));
        await tap('#photoInput');
        await page.locator('#photoInput[data-native-cancel=true]').waitFor();
        await cdp.detach();
      }
      await page.waitForTimeout(300);
      assert(await page.locator('#quoteTools[open] .photo-access[open]').isVisible());
      assert.equal(await page.locator('.item-count').inputValue(),'3');
      await animate();
      const closed = await sample();
      for (let i=0;i<4;i++) assert(Math.abs(initial[i]-closed[i])<=2,initial+' -> '+closed);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1});
