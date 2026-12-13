const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;

async function check(browser, width) {
  const page = await browser.newPage({
    viewport: {width, height: width === 320 ? 568 : 740}, isMobile: true, hasTouch: true,
  });
  page.setDefaultTimeout(6000);
  const tap = q => page.locator(q + ':visible').first().tap();
  const settle = () => page.waitForTimeout(350);
  const price = () => page.locator('.compact-price').evaluate(el => {
    const metrics = (node, pseudo) => {
      const s = getComputedStyle(node, pseudo);
      return [s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing];
    };
    return [metrics(el.querySelector('.dock-amount')), metrics(el.querySelector('b'), '::before'),
      metrics(el.querySelector('small'))];
  });
  const header = () => page.evaluate(() => {
    const bounds = selector => {
      const r = document.querySelector(selector).getBoundingClientRect();
      return [r.left, r.top, r.width, r.height];
    };
    return {
      boxes: ['header', '.brand', '.question-progress', 'main > em'].map(bounds),
      filled: document.querySelectorAll('.question-progress .on').length,
      total: document.querySelectorAll('.question-progress i').length,
    };
  });
  await page.goto(ORIGIN);
  await tap('[data-value="11~20평"]');
  await tap('[data-value=포장이사]');
  await settle();
  const originalPrice = await price();
  await tap('[data-act=deferDate]');
  await settle();
  assert.deepEqual(await price(), originalPrice);
  await tap('[data-act=manualAddress]');
  await page.locator('#manual').fill('서울 역삼동'); await tap('[data-act=useManual]');
  await openManualFloor(page);
  await page.locator('#floorValue').waitFor();
  await settle();
  for (const action of ['edit1','editService']) {
    await tap('.answer-turn summary');
    const original = await header();
    const scroll = await page.evaluate(() => scrollY);
    await tap('.answer-turn [data-act='+action+']');
    await settle();
    assert.deepEqual(await header(), original);
    if (action === 'editService') {
      await tap('[data-value=반포장이사]');
      assert.deepEqual(await header(), original);
      await page.reload();
      await page.locator('.service-editor').waitFor();
      assert.deepEqual(await header(), original);
      await tap('[data-act=next]');
    } else await page.getByText('수정 취소',{exact:true}).tap();
    await openManualFloor(page);
    await page.locator('#floorValue').waitFor();
    await settle();
    assert.deepEqual(await header(), original);
    assert.equal(await page.evaluate(() => scrollY), scroll);
  }
  console.log(width, 'PASS');
  await page.close();
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try { await Promise.all([320,360,390,430].map(width => check(browser,width))); }
  finally { await browser.close(); }
})();
