const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Returning to a deferred stop replaces the inline address editor with a separate recap.
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, CHROME, WK, SHOTS } = process.env;
assert(ORIGIN);
(async () => {
  const browser = await pw[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const width of [320, 360, 390, 430]) {
      const page = await browser.newPage({
        viewport: { width, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(4500);
      await page.route('**/*', r => r.request().url().startsWith(ORIGIN + '/') ? r.continue() : r.abort());
      const tap = selector => page.locator(selector + ':visible').first().tap();
      const act = name => tap('[data-act=' + name + ']');
      await page.goto(ORIGIN);
      await tap('[data-value="11~20평"]');
      await tap('[data-value=포장이사]');
      await act('deferDate');
      for (const [index, area] of ['서울 역삼동', '서울 잠실동'].entries()) {
        await act('manualAddress');
        await page.locator('#manual').fill(area); await act('useManual');
        assert(await page.locator('.unit-entry input').isVisible());
        assert(!await page.locator('#floorValue').isVisible());
        const unit = page.locator('[data-field=detail'+index+']');
        const unitText = index ? '802호' : '401호';
        await unit.fill(unitText);
        await unit.press('Enter');
        await openManualFloor(page);
        await act('showCarry');
        await act('unsureTransport');
        await continueCarryDetails(page);
        await act('back');
        await page.locator('.quick-transport').waitFor();
        await act('back');await act('back');await unit.waitFor();
        assert.equal(await unit.inputValue(),unitText);
        await openManualFloor(page);
        assert.equal(await page.locator('#floorValue').inputValue(), index ? '8' : '4');
        await act('showCarry');
        const answer = page.locator('[data-answer=togglePlace]');
        await answer.waitFor();
        assert.match(await answer.innerText(),new RegExp(index ? '8층' : '4층'));
        assert.equal(await page.locator('.place-recap,#floor,.detail-address').count(),0);
        await tap('.answer-turn summary');
        const history=page.locator('.answer-history');
        assert.match(await history.innerText(),new RegExp(unitText));
        assert.match(await history.innerText(),new RegExp(area));
        await tap('.answer-turn summary');
        await answer.tap();
        assert.equal(await page.locator('#floorValue').inputValue(), index ? '8' : '4');
        await act('showCarry');
        await act('unsureTransport');await continueCarryDetails(page);
      }
      await page.locator('#reviewPrice').waitFor();
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
