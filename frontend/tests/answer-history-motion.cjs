const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
async function check(browser, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 520 }, isMobile: true, hasTouch: true, reducedMotion,
  });
  page.setDefaultTimeout(5000);
  await page.goto(ORIGIN);
  const tap = q => page.locator(q + ':visible').first().tap();
  await tap('[data-value="11~20평"]');
  await tap('[data-value=포장이사]');
  // The rows must keep the same horizontal bounds even during the closing
  // frames, when the native details element has already lost its open flag.
  const plan = page.locator('.plan-recap summary');
  await plan.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const bounds = await plan.evaluate(async summary => {
    const row = summary.parentElement.querySelector('.group');
    const samples = [];
    for (let i = 0; i < 2; i++) {
      summary.click();
      const end = performance.now() + 300;
      do {
        const r = row.getBoundingClientRect();
        if (r.width) samples.push([r.left, r.right]);
        await new Promise(requestAnimationFrame);
      } while (performance.now() < end);
    }
    return samples;
  });
  assert(bounds.length && bounds.every(([l,r]) =>
    Math.abs(l-bounds[0][0]) < 1 && Math.abs(r-bounds[0][1]) < 1), JSON.stringify(bounds));
  // A tap anywhere outside the list must only dismiss it, including sticky
  // controls and the recent answer in the same row as the trigger.
  for (const selector of ['header [data-act=call]', '.quote-dock .dock-open', '.last-answer']) {
    await plan.tap();
    const button = page.locator(selector).first();
    const {x,y,width,height} = await button.boundingBox();
    const point = [x+width/2, y+height/2];
    assert(await page.evaluate(([x,y]) => document.elementFromPoint(x,y).matches('.history-dismiss'), point), selector);
    await page.touchscreen.tap(...point);
    await page.locator('.history-dismiss').waitFor({state:'hidden'});
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert(await plan.isVisible());
    assert(await button.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
    }));
  }
  await tap('[data-act=deferDate]');
  await tap('[data-act=manualAddress]');
  await page.locator('#manual').fill('서울 역삼동'); await tap('[data-act=useManual]');
  await openManualFloor(page);
  await page.locator('#floorValue').waitFor();
  await page.waitForTimeout(400);
  const heading = page.locator('.answer-turn summary');
  await page.evaluate(() => window.scrollTo(0, 28));
  const initial = await heading.boundingBox();
  const recent = page.locator('.last-answer').first();
  const original = await recent.boundingBox();
  for (const open of [true, false]) {
    await heading.tap();
    const frames = await heading.evaluate(async el => {
      const samples = [];
      const turn = el.closest('.answer-turn');
      const list = turn.querySelector('.answer-history');
      const end = performance.now() + 320;
      do {
        samples.push([turn.nextElementSibling.getBoundingClientRect().top, Number(getComputedStyle(list).opacity)]);
        await new Promise(requestAnimationFrame);
      } while (performance.now() < end);
      return samples;
    });
    const current = await heading.boundingBox();
    assert(Math.abs(initial.x-current.x)<1 && Math.abs(initial.y-current.y)<1, JSON.stringify({initial,current}));
    assert(frames.every(([top]) => Math.abs(top-frames[0][0]) < 1), JSON.stringify(frames));
    if (reducedMotion === 'no-preference') assert(frames.some(([,opacity]) => opacity > 0 && opacity < 1));
    assert.equal(await page.locator('.answer-history .group').first().isVisible(), open);
    assert.deepEqual(await recent.boundingBox(), original);
    assert.equal(await recent.evaluate(button => {
      const r = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2));
    }), !open);
  }
  await heading.evaluate(async el => {
    el.click();
    await new Promise(r => setTimeout(r, 65));
    el.click();
  });
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.answer-history .group').first().isVisible(), false);
  await heading.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  assert(await heading.evaluate(el => document.activeElement === el && !el.parentElement.open));
  await heading.tap();
  await page.touchscreen.tap(3, 240);
  await page.locator('.answer-turn details:not([open])').waitFor();
  await heading.tap();
  await tap('.answer-turn [data-act=search]');
  await page.locator('.address-search-trigger').waitFor();
  await page.close();
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    for (const motion of ['no-preference','reduce']) await check(browser, motion);
  } finally { await browser.close(); }
})();
