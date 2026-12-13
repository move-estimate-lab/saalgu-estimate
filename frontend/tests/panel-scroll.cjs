const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;

async function verifyScroll(page, selector, header, footer) {
  const body = page.locator(selector);
  const head = page.locator(header);
  const bar = await head.boundingBox();
  const box = await body.boundingBox();
  assert(box.y >= bar.y + bar.height - 1, 'scroll area overlaps the header');
  if (footer) assert(box.y + box.height <= (await page.locator(footer).boundingBox()).y + 1);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 900);
  await page.waitForFunction(q => document.querySelector(q).scrollTop > 0, selector);
  assert.deepEqual(await head.boundingBox(), bar);
  assert(await body.evaluate(el => el.closest('dialog').scrollTop === 0 && el.scrollWidth === el.clientWidth));
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME, ignoreDefaultArgs: ['--hide-scrollbars'],
  });
  try {
    const page = await browser.newPage({viewport:{width:480,height:540}});
    page.setDefaultTimeout(5000);
    await page.route('**/*', r => r.request().url().startsWith(ORIGIN + '/') ? r.continue() : r.abort());
    await page.goto(ORIGIN);
    const click = q => page.locator(q + ':visible').first().click();
    await click('header [data-act=call]');
    await page.locator('dialog.callback[open]:not([data-transition])').waitFor();
    await click('dialog .requests>summary');
    await verifyScroll(page, '.sheet-body', 'dialog.callback > .row');
    await click('[data-act=callReview]');
    await click('.review-answers [data-tool=inventory]');
    const first = page.locator('[data-item-icon]').first();
    await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
    const initial = await first.boundingBox();
    for (let i=0;i<5;i++) await addCargo(page, await page.locator('[data-item-icon]').nth(i).getAttribute('data-item-icon'));
    assert.deepEqual(await first.boundingBox(), initial);
    await verifyScroll(page, '.inventory-scroll', '.tool-head', '.inventory-total');
    await click('[data-tool=confirmItems]');
    await click('[data-act=returnToCall]');
    await click('.sheet-close');
  } finally { await browser.close() }
})();
