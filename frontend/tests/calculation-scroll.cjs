const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;

async function check(browser, width, height, reducedMotion) {
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion});
  page.setDefaultTimeout(5000);
  await page.goto(ORIGIN);
  const tap = q => page.locator(q+':visible').first().tap();
  await tap('[data-value="11~20평"]');
  await tap('[data-value=포장이사]');
  await tap('.dock-amount');
  await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
  const title = page.locator('#quoteTools .calculation-rules > summary');
  const measure = () => title.evaluate(el => {
    const body = el.closest('.panel-body').getBoundingClientRect();
    const section = el.parentElement.getBoundingClientRect();
    return {top:el.getBoundingClientRect().top-body.top, end:section.bottom-body.top, height:body.height};
  });
  await title.evaluate(el => el.scrollIntoView({block:'end',behavior:'instant'}));
  const before = await measure();
  await title.tap();
  await page.waitForTimeout(350);
  const open = await measure();
  assert(open.top >= -1, 'heading hidden behind panel header');
  if (open.end-open.top <= open.height-16)
    assert(open.end <= open.height+1, JSON.stringify(open));
  else assert(open.top <= 10, JSON.stringify(open));
  await title.tap();
  await page.waitForTimeout(350);
  assert(Math.abs((await measure()).top-before.top)<=2, 'reading position lost');
  await page.close();
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    await Promise.all([[320,390,'no-preference'],[360,740,'reduce'],[390,844,'no-preference']]
      .map(args=>check(browser,...args)));
  } finally {await browser.close()}
})();
