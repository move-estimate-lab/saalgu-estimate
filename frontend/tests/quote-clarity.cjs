const { openCargo, finishCargo } = require('./add-cargo.cjs');
const { deferFloorAndCarry } = require('./carry-steps.cjs');
const { addCargo } = require('./add-cargo.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  pw = require(process.env.PW || 'playwright');
(async () => {
  const origin = new URL(process.env.ORIGIN || 'http://127.0.0.1:48762').origin;
  assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
  const browser = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    await Promise.all(
      [320, 390].map(async (width) => {
        for (const role of ['undecided', 'truck']) {
          const p = await browser.newPage({
            viewport: { width, height: width === 320 ? 640 : 844 },
            hasTouch: true,
            isMobile: true,
            reducedMotion: 'reduce',
          });
          const errors = [];
          p.on('pageerror', (e) => errors.push(e.message));
          p.setDefaultTimeout(5000);
          const l = (q) => p.locator(q + ':visible').first(),
            tap = (q) => l(q).tap(),
            a = (k) => tap('[data-act=' + k + ']'),
            t = (k) => tap('[data-tool=' + k + ']');
          async function manual(x) {
            await l('#chatStreet').fill(x);
            await a('sendChatStreet');
          }
          async function snap(n) {
            await p.waitForTimeout(300);
            assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            if (process.env.SHOTS) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              await p.screenshot({ path: process.env.SHOTS + '/' + role + width + n + '.png' });
            }
          }
          await p.route('**/*', (r) => {
            const url = new URL(r.request().url());
            if (url.origin !== origin) return r.abort();
            if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
              errors.push(url.pathname);
              return r.abort();
            }
            return r.continue();
          });
          await p.goto(origin);
          if (role === 'undecided') {
            await a('unknown');
            await tap('[data-key=type][data-value="상담 후 결정"]');
            await a('deferDate');
            await manual('서울 강남구');
            await l('[data-unit-address]').press('Enter');
            await deferFloorAndCarry(p);
            await a('pending');
            await a('finishPackingInventory');
            await l('.review-rates').waitFor();
            assert.equal(await p.locator('.rate-choice').count(), 3);
            assert.match(await l('#priceCaveat').innerText(), /짐 추가비/);
            assert.doesNotMatch(await l('.review-rates').innerText(), /용달|보관이사/);
            const before = await l('.review-rates').innerText();
            await snap('Before');
            await tap('.review-answers [data-tool=inventory]');
            await addCargo(p, '냉장고');
            await snap('Quick');
            await t('confirmItems');
            await l('#quoteTools').waitFor({ state: 'hidden' });
            await snap('After');
            assert.notEqual(await l('.review-rates').innerText(), before);
            const rect = await l('.rate-choice').boundingBox();
            assert(rect.y >= 48 && rect.y + rect.height < 500, JSON.stringify(rect));
            const priceOffer = await l('.rate-choice[data-value="포장이사"] strong').innerText();
            await tap('.rate-choice[data-value="포장이사"]');
            await snap('PackingCheck');
            // Existing items survive the service change. Only unanswered packing questions follow.
            await l('[data-chat-question=largeItemStatus]').waitFor();
            assert.match(await l('[data-chat-reply=cargo]').innerText(), /냉장고 1개/);
            await p.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();
            await p.getByRole('button', { name: '나중에 확인할게요' }).tap();
            await snap('Select');
            assert.equal(await l('#reviewPrice').innerText(), priceOffer);
            assert.match(await l('.review-answers').innerText(), /주방 짐·옷 · 포장 요청/);
            await tap('.review-answers [data-act=editService]');
            const scope = p.locator('dialog[open][data-sheet=editService]');
            await scope.locator('[data-key=staff][data-value="필요 없어요"]').tap();
            await scope.locator('button[type=submit]').tap();
            await scope.waitFor({ state: 'hidden' });
            await l('#reviewPrice').waitFor();
            await snap('Returned');
            await p.locator('.review-route').waitFor();
            assert.match(await l('.review-answers').innerText(), /서울 강남구/);
            assert.equal(
              await p
                .locator('.review-answers [data-tool=inventory] [role=listitem]')
                .filter({ hasText: '냉장고' })
                .getByText('1개', { exact: true })
                .count(),
              1,
            );
            assert.equal(await l('#reviewPrice').innerText(), '39~50만 원');
            // Observe the actual location once the browser has brought the row into view.
            // WebKit and Chromium scroll a tapped, off-screen row by different amounts.
            const trigger = l('.review-answers [data-tool=inventory]');
            await trigger.tap();
            const triggerBox = await trigger.boundingBox();
            const beforePrice = await l('#reviewPrice').boundingBox();
            for (const item of ['침대', '세탁기']) await addCargo(p, item);
            await snap('Vehicle');
            await t('confirmItems');
            await l('#quoteTools').waitFor({ state: 'hidden' });
            assert.match(await l('.review-answers').innerText(), /잔짐 · 나중에 확인/);
            await snap('Repriced');
            assert.equal(await l('#reviewPrice').innerText(), '101~129만 원');
            const bar = await l('.question-progress').boundingBox();
            const returned = await trigger.boundingBox();
            assert(await trigger.evaluate((row) => row === document.activeElement));
            if (beforePrice.y < bar.y + bar.height) {
              assert(Math.abs(triggerBox.y - returned.y) <= 2, 'deep reading position changed');
              assert.match(await l('.quote-dock').innerText(), /101~129만 원/);
              await p.keyboard.press('Home');
              await p.waitForFunction(() => scrollY < 2);
              // Home reaches earlier replies. The visible shortcut must restore the quote.
              await p.getByRole('button', { name: '견적서 보기', exact: true }).tap();
            }
            const price = await l('#reviewPrice').boundingBox();
            assert(price.y >= bar.y + bar.height && price.y < 300, JSON.stringify(price));
            assert.match(await l('#priceCaveat').innerText(), /2.5~5톤/);
          } else {
            await tap('.truck');
            await manual('서울 중구 세종대로 110');
            await a('continueVanAddress');
            await manual('부산 해운대구');
            await a('continueVanAddress');
            await tap('[data-value=vehicle]');
            await openCargo(p);
            await addCargo(p, '냉장고');
            await finishCargo(p);
            await a('continueTrip');
            await a('skipTripText');
            await tap('[data-act=answerRide][data-value=no]');
            await l('#reviewPrice').waitFor();
            await snap('Before');
            assert.equal(await l('#reviewPrice').innerText(), '74~78만 원');
            assert.match(await l('.distance-row').innerText(), /직선/);
            await t('quote');
            await t('distance');
            const distance = l('#kmForm input');
            await distance.fill('3001');
            await tap('#kmForm button');
            assert.equal(await distance.getAttribute('aria-invalid'), 'true');
            assert(await distance.evaluate((el) => el === document.activeElement));
            assert.match(await l('#kmIssue').innerText(), /3,000km/);
            await distance.fill('12.34');
            assert.match(await l('#kmIssue').innerText(), /소수 첫째/);
            await distance.fill('400');
            assert.equal(await distance.getAttribute('aria-invalid'), null);
            await snap('Input');
            await tap('#kmForm button');
            await l('#reviewPrice').waitFor();
            await snap('After');
            assert.equal(await l('#reviewPrice').innerText(), '88~92만 원');
            assert.match(await l('.distance-row').innerText(), /78만 원/);
            await tap('.review-route [data-act=edit3]');
            await snap('Edit');
            await l('[name=street]').fill('서울 종로구');
            await p.locator('dialog[open] button[form=chat-answer-editor]').tap();
            await p.locator('dialog[open]').waitFor({ state: 'hidden' });
            await snap('Changed');
            assert.equal(await l('#reviewPrice').innerText(), '10~14만 원');
            assert.match(await l('.distance-row').innerText(), /직선/);
            assert.doesNotMatch(await l('.distance-row').innerText(), /400km/);
            await t('quote');
            await t('distance');
            await t('showRoute');
            await l('.route-panel [data-act=map]').waitFor();
            assert.equal(await l('.route-panel').evaluate((e) => e.open), true);
          }
          assert.deepEqual(errors, []);
          await p.close();
          console.log(role, width, 'PASS');
        }
      }),
    );
  } finally {
    await browser.close();
  }
})();
