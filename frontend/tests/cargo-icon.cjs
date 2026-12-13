const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    const page = await browser.newPage({viewport:{width:320,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4500);
    await page.goto(ORIGIN);
    const tap = selector => page.locator(selector + ':visible').first().tap();
    for (const selector of ['[data-value="11~20평"]','[data-value=포장이사]','.dock-amount','[data-tool=inventory]'])
      await tap(selector);
    const picker = page.locator('#choiceSheet');
    const option = name => picker.getByRole('button',{name,exact:true});
    const close = () => picker.waitFor({state:'hidden'});
    const desk = () => tap('[data-item-icon=책상]');
    await desk();
    await page.keyboard.press('Escape');
    await close();
    assert.equal(await page.locator('.item-row').count(),0);

    await desk();
    assert.equal(await picker.locator('h2').innerText(),'책상 종류');
    assert.equal(await option('120cm').count(),0);
    await option('모션데스크').tap();
    await option('잘 모르겠어요').tap();
    assert.equal(await page.locator('.item-row').count(),0);
    await option('담기').tap();
    await close();
    assert.equal(await page.locator('.item-row select').inputValue(),'모션데스크');

    for (const quantity of [1,2]) {
      await desk();
      await option('기본 책상').tap();
      await option('120cm').tap();
      await option('담기').tap();
      await close();
      const last = page.locator('.item-row').last();
      assert.equal(await last.locator('select').inputValue(),'책상(1200)');
      assert.equal(await last.locator('.item-count').inputValue(),String(quantity));
    }
    await tap('[data-item-icon=세탁기]');
    await picker.getByRole('searchbox').fill('드럼 16kg');
    await option('드럼세탁기 · 16kg').tap();
    await option('담기').tap();
    await close();
    assert.equal(await page.locator('.item-row select').last().inputValue(),'드럼세탁기(16kg)');
    const bed = page.getByRole('button',{name:'침대 상세 선택',exact:true});
    assert.equal(await bed.count(),1);
    assert.equal(await page.locator('.quick-items button:not([data-item-icon])').count(),0);
    await addCargo(page,'침대');
    assert.equal(await page.locator('[data-item-icon=침대]:visible').getAttribute('data-count'),'1');
    assert.equal(await page.locator('.item-row select').last().inputValue(),'');
  } finally {await browser.close()}
})();
