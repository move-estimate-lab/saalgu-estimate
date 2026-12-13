const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;

async function check(browser, type, mode) {
  const page = await browser.newPage({
    viewport: {width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
  });
  page.setDefaultTimeout(4500);
  const visible = selector => page.locator(selector + ':visible').first();
  const addStorage = visible('[data-act=addStorage]');
  const period = visible('[data-field=storagePeriod]');

  await page.goto(ORIGIN);
  await visible('[data-value="11~20평"]').click();
  await visible('[data-key=type][data-value="' + type + '"]').click();
  await addStorage.click();
  await period.fill('10일');

  if (mode === 'screen') await visible('header [data-act=back]').click();
  else await page.goBack();
  await addStorage.waitFor();
  assert.match(await page.locator('main').innerText(), /언제 새집에서 받으세요/);
  assert.match(await page.locator(".plan-recap").textContent(),new RegExp(type));

  await page.goForward();
  await period.waitFor();
  assert.equal(await period.inputValue(),'10일');
  assert.match(await page.locator('.plan-recap').textContent(), new RegExp(type));

  await page.reload();
  await page.goBack();
  await addStorage.waitFor();
  await page.goBack();
  await visible('.service-question').waitFor();
  await page.close();
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    for (const type of ['일반이사','반포장이사','포장이사']) {
      for (const mode of ['screen','browser']) await check(browser,type,mode);
    }
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode = 1;});
