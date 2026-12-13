const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Run on an isolated server. Clipboard writes are simulated, and all contact details are fictional.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  pw = require(process.env.PW || 'playwright');
(async () => {
  const origin = process.env.ORIGIN;
  assert(origin, 'Set ORIGIN to an isolated demo server');
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    await Promise.all(
      [
        [320, 640],
        [360, 740],
        [390, 844],
      ].map(async ([width, height]) => {
        const p = await b.newPage({
          viewport: { width, height },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        });
        p.setDefaultTimeout(5000);
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await p.addInitScript(() =>
          Object.defineProperty(navigator, 'clipboard', {
            value: {
              async writeText(value) {
                if (!window.allowCopy) throw new Error('Simulated clipboard failure');
                window.copied = value;
              },
            },
          }),
        );
        const l = (q) => p.locator(q + ':visible').first(),
          tap = (q) => l(q).tap(),
          a = (k) => tap('[data-act=' + k + ']'),
          t = (k) => tap('[data-tool=' + k + ']'),
          v = (k) => tap('[data-value="' + k + '"]');
        async function snap(name) {
          await p.waitForTimeout(270);
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          if (process.env.SHOTS) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            await p.screenshot({ path: process.env.SHOTS + '/' + width + name + '.png' });
          }
        }
        await p.goto(origin);
        await v('11~20평');
        await v('포장이사');
        await a('deferDate');
        await a('call');
        assert.match(await l('.callback').innerText(), /필수 항목에 동의해요/);
        await snap('call');
        await tap('.callback [data-act=back]');
        await selectTestApartment(p);
        await p.locator('[data-unit-address]').fill('101동');
        await p.locator('[data-unit-address]').press('Enter');
        await openManualFloor(p);
        await l('[data-field=f0]').fill('5');
        await a('showCarry');
        await a('liftRide');
        await continueCarryDetails(p);
        await a('manualAddress');
        await l('#manual').fill('가상도착지');
        await a('useManual');
        await openManualFloor(p);
        await l('[data-field=f1]').fill('3');
        await a('showCarry');
        await a('stairsOnly');
        await continueCarryDetails(p);
        await a('finishPackingInventory');
        await p.getByRole('button', {name:/상세·비교/}).tap();
        await t('exportQuote');
        assert.equal(await l('.export-price-option input').isChecked(),false);
        await l('.export-more summary').click();
        await p.getByRole('button',{name:'내용 복사'}).click();
        assert((await p.evaluate(()=>getSelection().toString())).includes('가상도착지'));
        await p.evaluate(()=>window.allowCopy=true);
        await p.getByRole('button',{name:'내용 복사'}).click();
        assert((await p.evaluate(()=>window.copied)).includes('가상도착지'));
        await t('close');
        await a('contactSection');
        await l('[data-person=name]').fill('테스트');
        await l('[data-person=phone]').fill('01000000000');
        await tap('[data-required]');
        await a('next');
        await l('.receipt-status').waitFor();
        await snap('receipt');
        const stops = p.locator('.receipt-sheet .review-route .stop');
        assert.equal(await stops.count(), 2);
        for (const [index, floor, method] of [[0,'5층','엘리베이터 이용'],[1,'3층','계단 이용']]) {
          const rows = stops.nth(index).locator('.review-stop-row > span');
          assert.deepEqual((await rows.allTextContents()).slice(0, 2), [floor, method]);
        }
        assert.deepEqual(errors, []);
        console.log(width, 'PASS copy fallback, retry, phone notice and receipt');
        await p.close();
      }),
    );
  } finally {
    await b.close();
  }
})();
