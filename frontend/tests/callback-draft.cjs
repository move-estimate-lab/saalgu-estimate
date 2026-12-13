const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const l = (q) => p.locator(q).first(),
      tap = (q) => l(q).tap(),
      a = (k) => tap('[data-act=' + k + ']'),
      v = (k) => tap('[data-value="' + k + '"]'),
      call = () => tap('header [data-act=call]'),
      close = async () => {
        await tap('dialog[open] [data-act=back]');
        await l('dialog.callback').waitFor({ state: 'hidden' });
      };
    const shot = async (n) => {
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/draft-' + n + '.png' });
    };
    await p.goto(process.env.ORIGIN);
    await tap('.truck');
    for(const area of ['강서구','양천구']){
      await p.locator('[data-act=manualAddress]:visible').first().tap();
      await p.locator('#manual').fill(area); await p.locator('[data-act=useManual]').tap();
      await p.locator('[data-act=continueVanAddress]').tap();
    }
    await tap('[data-value=vehicle]');
    await addCargo(p,'책상');
    await call();
    const name = '상담초안고객',
      memo = '주차장 입구에서 만나요';
    await l('dialog [data-person=name]').fill(name);
    await tap('dialog .requests>summary');
    await l('dialog [data-field=requestNote]').fill(memo);
    await a('callReview');
    await tap('.review-answers [data-tool=inventory]');
    await tap('#quoteTools [data-tool=plus]');
    await tap('#quoteTools [data-tool=confirmItems]');
    await l('#quoteTools').waitFor({state:'hidden'});
    assert.equal(await l('.review-answers').getByRole('listitem').filter({hasText:'책상'}).getByText('2개', {exact: true}).count(), 1);
    await a('returnToCall');
    await p.reload();
    assert.equal(await l('dialog [data-person=name]').inputValue(),name);
    await a('callReview');
    await tap('.review-answers [data-tool=inventory]');
    await tap('#quoteTools [data-tool=minus]');
    await p.goBack();
    assert.equal(await l('.review-answers').getByRole('listitem').filter({hasText:'책상'}).getByText('2개', {exact: true}).count(), 1);
    await a('returnToCall');
    if (!await l('dialog [data-field=requestNote]').isVisible()) await tap('dialog .requests>summary');
    assert.equal(await l('dialog [data-field=requestNote]').inputValue(),memo);
    await close();
    assert(!(await p.evaluate(() => JSON.stringify(localStorage))).includes(name));
    assert.deepEqual(errors, []);
    console.log(
      'PASS shared cargo edits, cancel, reload and private callback contact',
    );
  } finally {
    await browser.close();
  }
})();
