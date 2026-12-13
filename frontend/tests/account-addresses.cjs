// The normal demo account has no addresses. Seed a session fixture in a local Vite build
// to exercise the same controls a production session mapper may enable.
const assert = require('node:assert/strict');
const { DEV_ORIGIN, PW, WK, CHROME } = process.env;
const origin = new URL(DEV_ORIGIN);
assert(['localhost', '127.0.0.1'].includes(origin.hostname));
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(6000);
    const addresses = [
      { label: '첫 번째 집', address: '서울 마포구 가상로 10', detail: '301호' },
      { label: '두 번째 집', address: '서울 강남구 가상로 20', detail: '502호' },
    ];
    const profile = { name: '가상 고객', addresses };
    await page.route(/\/src\/app\/account-login\.ts(?:\?.*)?$/, (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: 'export const entryAccount = {restore: async () => (' + JSON.stringify(profile) + ')};',
      }),
    );
    await page.goto(origin.origin);
    await page.locator('.truck').tap();
    for (const [i, item] of addresses.entries()) {
      assert.equal(await page.locator('main .saved-addresses').count(), 0);
      await page.locator('main [data-act=manualAddress]').tap();
      await page.locator('#manual').fill(item.address);
      await page.locator('[data-act=useManual]').tap();
      await page.locator('[data-unit-address]').fill(item.detail);
      if (!i) await page.locator('[data-act=continueVanAddress]').tap();
    }
    await page.locator('[data-act=call]:visible').first().tap();
    const call = page.locator('dialog[open]');
    await call.locator('[data-act=callReview]').tap();
    const route = page.locator('.review-route');
    for (const item of addresses) assert((await route.innerText()).includes(item.address));
    await page.locator('[data-act=edit2]').tap();
    assert.equal(await page.locator('main .saved-addresses').count(),0);
    await page.locator('[data-act=manualAddress]').first().tap();
    await page.locator('#manual').fill('서울 가상로 33');
    await page.goBack();
    await page.locator('[data-act=cancelEdit]').tap();
    assert((await route.innerText()).includes(addresses[0].address));
    await page.locator('[data-act=returnToCall]').tap();
    assert.equal(await call.locator('[data-address]').count(),0);
    console.log('shared address editor and cancellation preserve both stops');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
