const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN} = process.env;

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'no-preference'});
    await page.goto(ORIGIN);
    await page.locator('[data-value="11~20평"]').first().click();
    await page.locator('[data-value=포장이사]').first().click();
    await page.locator('.dock-amount').click();
    await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
    const section = page.locator('#quoteTools .calculation-rules');
    for (const manual of [false,true]) {
      for (const instant of [false,true]) {
        const state = await section.evaluate(async (el, {manual,instant}) => {
          const body = el.closest('.panel-body');
          const title = el.querySelector('summary');
          el.dataset.scroll = manual ? 'manual' : 'auto';
          el.dataset.motion = instant ? 'none' : 'auto';
          title.scrollIntoView({block:'end',behavior:'instant'});
          const start = body.scrollTop;
          title.click();
          const animated = el.hasAttribute('data-fold-motion');
          await new Promise(resolve => setTimeout(resolve,400));
          const travel = body.scrollTop - start;
          title.click();
          await new Promise(resolve => setTimeout(resolve,400));
          return {animated,travel,closed:!el.open,restored:Math.abs(body.scrollTop-start)<2};
        }, {manual,instant});
        assert.equal(state.animated,!instant);
        assert.equal(state.travel > 1,!manual);
        assert.ok(state.closed && state.restored);
      }
    }
    const storage = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'no-preference'});
    storage.setDefaultTimeout(5000);
    await storage.goto(ORIGIN);
    for (const selector of ['[data-value="11~20평"]', '[data-key=type][data-value="일반이사"]', '[data-act=addStorage]']) {
      await storage.locator(selector).first().click();
    }
    assert(await storage.locator('.storage-dates #dateValue').isVisible());
    assert(await storage.locator('.storage-dates [data-field=pickupDate]').isVisible());
    assert.equal(await storage.locator('.storage-dates summary').count(), 0);
  } finally {await browser.close()}
})();
