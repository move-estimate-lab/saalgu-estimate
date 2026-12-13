const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    {
      const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
      context.setDefaultTimeout(5000);
      const page = await context.newPage();
      const size = (value) => page.locator('[data-key=size][data-value="' + value + '"]');
      const returnToSize = async () => {
        await page.goBack();
        await page.locator('.sizes, .draft-choice').first().waitFor();
        assert.equal(await page.locator('.draft-choice').count(), 0, 'Back should restore the size question');
      };
      const url = new URL('/', ORIGIN).href;
      await page.goto(url);
      await size('11~20평').tap();
      await page.locator('.service-question').waitFor();
      await returnToSize();
      assert.equal(await size('11~20평').getAttribute('aria-pressed'), 'true');
      await page.reload();
      await size('21~45평').tap();
      await page.locator('.service-question').waitFor();
      await returnToSize();
      assert.equal(await size('21~45평').getAttribute('aria-pressed'), 'true');
      await page.locator('.truck').tap();
      await page.locator('.address-search-trigger').waitFor();
      await returnToSize();
      await size('11~20평').tap();
      await page.locator('.service-question').waitFor();
      const fresh = await context.newPage();
      await fresh.goto(url);
      await fresh.locator('.draft-choice').waitFor();
      await fresh.locator('[data-act=startFresh]').tap();
      await fresh.locator('.sizes').waitFor();
      {
        assert.equal(await fresh.locator('header .back').count(), 0);
        await fresh.goBack();
      }
      await fresh.locator('.draft-choice').waitFor();
      await context.close();
      console.log('Browser back and reload passed');
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
