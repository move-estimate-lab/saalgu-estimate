const {selectTestApartment} = require('./kakao-address.cjs');
const { chromium, webkit } = require(process.env.PW || 'playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await (process.env.WK ? webkit : chromium).launch({ executablePath: process.env.WK || process.env.CHROME });
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
  });
  const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
  let p = await context.newPage(),
    l = (q) => p.locator(q).first(),
    t = (x) => l('[data-tool=' + x + ']').tap(),
    a = (x) => l('[data-act=' + x + ']').tap();
  context.setDefaultTimeout(5000);
  try {
    await p.goto(origin);
    await l('.truck').tap();
    await selectTestApartment(p);
    await l('[data-unit-address]').fill('101동 502호');
    await p.close();
    p = await context.newPage();
    await p.goto(origin);
    await t('recent');
    await l('[data-unit-address]').waitFor();
    assert.equal(await l('[data-unit-address]').inputValue(), '101동 502호');
    assert.match(await l('main').innerText(), /살구아파트/);
    await a('continueVanAddress');
    await t('more'); await t('optionalArea');
    await l('[data-field=area]').fill('서울 강동구');
    await a('next');
    await l('[data-value=vehicle]').tap();
    await l('.cargo-picker [data-cargo-draft]').fill('의자 2개');
    await a('cargoDone');
    await t('quote');
    await p.goBack();
    await l('#quoteTools').waitFor({ state: 'hidden' });
    assert((await l('.van-recap').textContent()).includes('살구아파트'));
    await t('calendar');
    await t('jumpPeriod');
    await l('[name=period]').fill('내년 봄');
    await l('button[form=periodForm]').tap();
    await p.close();
    p = await context.newPage();
    await p.goto(origin);
    await t('recent');
    assert((await l('.van-recap').textContent()).includes('살구아파트'));
    assert((await l('main').innerText()).includes('내년 봄'));
    await a('continueTrip');
    await l('.overview').waitFor();
    await t('more');
    await t('library');
    await t('savePlan');
    await t('close');
    await t('quote');
    await t('compare');
    await t('allRates');
    await l('[data-tool=applyService][data-staff="필요 없어요"]').tap();
    await p.locator('#quoteTools').waitFor({state:'hidden'});
    assert(await l('#staffChoices[data-layout=question]').isHidden());
    assert.match(await l('.dock-open').getAttribute('aria-label'), /주방과 옷은 직접/);
    await a('next');
    assert((await l('main').innerText()).includes('포장이사'));
    await t('more');
    await t('library');
    await t('restore');
    await a('contactSection');
    await l('.contact-sheet').waitFor();
    await l('[data-person=name]').fill('예시 고객');
    await t('more');
    await t('library');
    await p.locator('[data-tool=restore]').last().tap();
    await l('[data-tool=acceptRestore]').waitFor();
    await t('close');
    assert.equal(await l('[data-person=name]').inputValue(), '예시 고객');
    await t('more');
    await t('library');
    await p.locator('[data-tool=restore]').last().tap();
    await t('acceptRestore');
    await l('#quoteTools').waitFor({ state: 'hidden' });
    await a('contactSection');
    assert.equal(await l('[data-person=name]').inputValue(), '');
    assert((await l('main').innerText()).includes('용달 · 차량만'));
    console.log('return, flexible period, pending address, compare and restore PASS');
  } finally {
    await browser.close();
  }
})();
