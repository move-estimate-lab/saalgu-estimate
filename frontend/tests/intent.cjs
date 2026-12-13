const {addFromList} = require('./add-cargo.cjs');
const {addCargo} = require('./add-cargo.cjs');
const { chromium, webkit } = require(process.env.PW || 'playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await (process.env.WK ? webkit : chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
  const page = () =>
    b.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
  let p = await page();
  const l = (q) => p.locator(q).first(),
    tap = (q) => l(q).tap(),
    a = (k) => tap('[data-act=' + k + ']'),
    t = (k) => tap('#quoteTools [data-tool=' + k + ']'),
    v = (k) => tap('[data-value="' + k + '"]');
  const errors = [];
  async function start() {
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(origin);
  }
  try {
    await start();
    await a('unknown');
    await tap('main [data-tool=compare]');
    await tap('#quoteTools [data-tool=guide]');
    for (const n of [0, 1]) await p.locator('.guide-answer').nth(n).tap();
    const range = await l('.guide-rate').innerText();
    await t('compare');
    assert.match(await l('.service-compare').innerText(), /추천|내 답변/);
    await t('guide');
    await t('guideItems');
    await addFromList(p,'냉장고');
    await t('confirmItems');
    assert.notEqual(await l('.guide-rate').innerText(), range);
    assert.match(await l('.guide-body').innerText(), /냉장고 1개/);
    await t('guideItems');
    await t('plus');
    await t('confirmItems');
    assert.match(await l('.guide-body').innerText(), /냉장고 2개/);
    await t('applyService');
    await l('#dateQuestion').waitFor();
    await p.close();
    p = await page();
    await start();
    await tap('.truck');
    await a('manualAddress');
    await l('#manual').fill('서울시청');await a('useManual');
      await a('continueVanAddress');
    await a('pending');
    await tap('[data-tool=allVanRates]');
    assert.notEqual(await l('[data-help="있음"] strong').innerText(),await l('[data-help="없음"] strong').innerText());
    await t('close');
    await v('vehicle');
    const amount=()=>l('.dock-open b').innerText();
    const emptyCost=await amount();
    await addCargo(p,'냉장고');assert.notEqual(await amount(),emptyCost);
    await p.locator('.cargo-picker [data-tool=minus]').tap();assert.equal(await amount(),emptyCost);
    await addCargo(p,'냉장고');await tap('.cargo-picker [data-tool=plus]');
    await a('cargoDone');
    assert.match(await l('.last-answer').innerText(),/냉장고 2개/);
    assert(await l('.trip-date [data-field=pickupTime]').isVisible());
    await l('[data-field=pickupTime]').fill('20시 이후');
    await tap('#dateValue');
    await tap('[data-tool=day]:not(:disabled)');
    await t('applyDay');
    await l('.review-sheet').waitFor();await p.reload();
    await p.locator('.review-route').waitFor();
    assert.match(await l('#reviewPickup').innerText(), /20시 이후/);
    await a('contactSection');
    await l('[data-field=contactTime]').fill('19시');
    assert.equal(await l('[data-field=pickupTime]').inputValue(), '20시 이후');
    assert.match(await l('#reviewPickup').innerText(), /20시 이후/);
    await p.goBack();
    await l('.dock-step [data-act=contactSection]').waitFor();
    assert.equal(await p.locator('.contact-sheet').count(),0);
    await p.goBack();
    await l('.trip-date').waitFor();
    assert.equal(await l('[data-field=pickupTime]').inputValue(), '20시 이후');
    assert(await l('.trip-date').isVisible());
    await tap('.trip-recap > summary');
    await tap('.van-recap [data-act=edit2]');
    await l('[data-field=handoff0]').fill('정문');
    await a('next');
    assert.deepEqual(errors, []);
    console.log(
      'PASS recommendation, item recalculation, same-day pickup, callback isolation and back order',
    );
  } finally {
    await b.close();
  }
})();
