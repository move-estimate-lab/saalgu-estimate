const {addFromList} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN, SHOTS} = process.env;

async function check(browser, width) {
  const page = await browser.newPage({
    viewport:{width,height:780}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
  });
  page.setDefaultTimeout(5000);
  await page.goto(ORIGIN);
  const tap = selector => page.locator(selector + ':visible').first().tap();
  await tap('[data-value="11~20평"]');
  await tap('[data-value=포장이사]');
  await tap('.dock-amount');
  await tap('[data-tool=inventory]');
  await addFromList(page,'세탁기');
  const picker = page.locator('#choiceSheet');
  const field = page.getByRole('button',{name:/^세탁기 종류와 규격,/});
  const value = page.locator('.appliance-type select').first();
  const option = name => picker.getByRole('button',{name,exact:true});
  const closed = () => picker.waitFor({state:'hidden'});

  assert((await field.innerText()).includes('종류 미정'));
  await field.tap();
  assert.equal(await option('잘 모르겠어요').getAttribute('aria-current'),'true');
  await page.keyboard.press('Escape');
  await closed();
  assert((await field.innerText()).includes('종류 미정'));
  await field.tap();
  await option('잘 모르겠어요').tap();
  assert.equal(await picker.locator('h2').innerText(),'세탁기 규격');
  await option('잘 모르겠어요').tap();
  assert(await picker.isVisible());
  await option('적용').tap();
  await closed();
  assert.equal(await value.inputValue(),'');
  assert((await field.innerText()).includes('종류 미정'));
  await field.tap();
  if (SHOTS && width === 390) await page.screenshot({path:SHOTS+'/types.png'});
  await option('드럼세탁기').tap();
  if (SHOTS && width === 390) await page.screenshot({path:SHOTS+'/sizes.png'});
  await option('잘 모르겠어요').tap();
  await option('적용').tap();
  await closed();
  assert.equal(await value.inputValue(),'드럼세탁기');

  await field.tap();
  await option('드럼세탁기').tap();
  await picker.getByRole('searchbox').fill('16kg');
  await option('16kg').tap();
  assert.equal(await value.inputValue(),'드럼세탁기');
  await option('적용').tap();
  await closed();
  assert.equal(await value.inputValue(),'드럼세탁기(16kg)');

  await field.focus();
  await page.keyboard.press('ArrowDown');
  await picker.waitFor();
  await page.keyboard.press('Escape');
  await closed();
  assert.equal(await value.inputValue(),'드럼세탁기(16kg)');
  assert(await field.evaluate(el => el.getRootNode().activeElement === el));
  await field.tap();
  await page.goBack();
  await closed();
  assert(await page.locator('#quoteTools[open]').isVisible());
  await page.close();
}

(async () => {
  const browser = await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {for (const width of [320,390]) await check(browser,width)}
  finally {await browser.close()}
})();
