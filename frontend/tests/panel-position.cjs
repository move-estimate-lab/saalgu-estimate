const {addCargo} = require('./add-cargo.cjs');
// Compare actual tap targets. LayoutShift entries omit recent user input.
const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;
async function check(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(6000);
  await page.route('**/*', r => r.request().url().startsWith(ORIGIN + '/') ? r.continue() : r.abort());
  await page.goto(ORIGIN);
  const el = q => page.locator(q + ':visible').first();
  const tap = q => el(q).tap();
  const y = async q => (await el(q).boundingBox()).y;
  const stable = async (q, before) => {
    await page.waitForTimeout(180);
    const after = await y(q);
    assert(Math.abs(after-before)<=2, width+' '+q+' '+before+' → '+after);
  };
  await tap('header [data-act=call]');
  await tap('[data-act=callReview]');
  const items = '.review-answers [data-tool=inventory]';
  await tap(items);
  const quick = '[data-item-icon]', apply = '[data-tool=confirmItems]';
  await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
  await el(quick).scrollIntoViewIfNeeded();
  const first = await y(quick), footer = await y(apply);
  for (let i=0;i<5;i++) {
    await addCargo(page, await page.locator(quick).nth(i).getAttribute('data-item-icon'));
    await stable(quick,first);
    await stable(apply,footer);
  }
  await tap(apply);
  await tap('[data-act=returnToCall]');
  await el('[data-act=callReview]').waitFor();
  assert.equal(await page.locator('[data-call^=lift],[data-call^=use]').count(), 0);
  await tap('[data-act=callReview]');
  await tap(items);
  const count = el('.item-count');
  await count.scrollIntoViewIfNeeded();
  await count.focus();
  for (const h of [390, 280, height]) {
    await page.setViewportSize({width, height:h});
    await page.waitForTimeout(200);
    assert(await count.evaluate(input => {
      const r = input.getBoundingClientRect();
      const dialog = input.closest('dialog');
      const head = dialog.querySelector('.tool-head').getBoundingClientRect();
      const footer = dialog.querySelector('.inventory-total').getBoundingClientRect();
      return input === document.activeElement && r.top >= head.bottom &&
        r.bottom <= Math.min(innerHeight, footer.top);
    }), 'Quantity obscured at ' + width + '×' + h);
  }
  await page.close();
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {await Promise.all([[320,640],[390,844],[430,932],[360,450]].map(size=>check(browser,...size)))}
  finally {await browser.close()}
})();
