const { openCargo, finishCargo } = require('./add-cargo.cjs');
const { deferTripDetails } = require('./chat-trip-answers.cjs');
// Compare actual controls through the quote. Never request a consultation.
const assert = require('node:assert/strict');
const { addCargo, addFromList } = require('./add-cargo.cjs');
const { PW, WK, CHROME, ORIGIN } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
async function check(browser, van) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'no-preference',
  });
  p.setDefaultTimeout(5500);
  const tap = (selector) =>
    p
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const picker = p.locator('#choiceSheet');
  const choose = (name) => picker.getByRole('button', { name, exact: true }).click();
  try {
    await p.goto(ORIGIN);
    await tap(van ? '.truck' : '[data-value="11~20평"]');
    if (!van) {
      await tap('[data-value=포장이사]');
      await act('deferDate');
    }
    await act('deferOrigin');
    await act('pending');
    if (van) await tap('[data-act=vanOption][data-value=vehicle]');
    await openCargo(p);
    for (const [item, type, size] of [
      ['냉장고', '양문형냉장고', '4도어'],
      ['세탁기', '드럼세탁기', '10kg'],
    ]) {
      await tap('[data-item-icon=' + item + ']');
      await choose(type);
      await choose(size);
      await choose('담기');
    }
    await finishCargo(p);
    if (!van) {
      assert.equal(await p.getByRole('textbox', { name: '잔짐 예상 박스 수' }).count(), 0);
      await p.getByRole('button', { name: '더 담을 짐이 있어요' }).tap();
      // WebKit omits the select's shadow tree from the parent list's innerText.
      const retained = p.locator('#quoteTools .inventory-items');
      for (const [item, size] of [
        ['냉장고', '4도어'],
        ['세탁기', '10kg'],
      ]) {
        const choice = retained.getByRole('button', { name: new RegExp('^' + item + ' 종류와 규격,') });
        await choice.waitFor({ state: 'visible' });
        assert((await choice.innerText()).includes(size), item + ' 규격이 유지되어야 합니다');
      }
      await finishCargo(p);
      await act('noWork');

      await p.getByRole('textbox', { name: '잔짐 예상 박스 수' }).fill('8');
    }
    if (!van) await act('finishPackingInventory');
    if (van) {
      await act('continueTrip');
      await deferTripDetails(p);
    }
    const row = p.locator('.review-answers [data-tool=inventory]');
    const original = await row.innerText();
    const price = p.locator('#reviewPrice');
    const amount = await price.innerText();
    // The cue lasts 660 ms. Observe the first visible frames in the browser
    // so the runner's wait for the dialog cannot outlive the animation.
    const missing = van ? '책상' : '에어컨';
    const observeFeedback = (applied) =>
      p.evaluate(
        ({ applied, missing }) => {
          const frames = [];
          window.reviewFeedback = frames;
          const sample = () => {
            const item = document.querySelector('.review-answers [data-tool=inventory]');
            const total = document.querySelector('#reviewPrice');
            if (
              !document.querySelector('#quoteTools[open]') &&
              item &&
              total &&
              item.innerText.includes(missing) === applied
            ) {
              frames.push({
                row: item.getAnimations().length > 0,
                price: total.getAnimations({ subtree: true }).length > 0,
              });
            }
            if (frames.length < 6) requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        },
        { applied, missing },
      );
    const feedback = async () => {
      await p.waitForFunction(() => window.reviewFeedback.length === 6);
      return p.evaluate(() => ({
        row: window.reviewFeedback.some((frame) => frame.row),
        price: window.reviewFeedback.some((frame) => frame.price),
      }));
    };
    assert.match(original, /4도어/);
    assert.match(original, /10kg/);
    if (!van) assert.match(original, /8박스/);
    await row.tap();
    const addMissing = () => (van ? addCargo(p, '책상') : addFromList(p, '에어컨'));
    await addMissing();
    await observeFeedback(false);
    await p.goBack();
    await p.locator('#quoteTools').waitFor({ state: 'hidden' });
    assert.equal(await row.innerText(), original);
    assert.deepEqual(await feedback(), { row: false, price: false }, '취소한 답을 변경으로 표시함');
    await row.tap();
    await addMissing();
    await observeFeedback(true);
    await p.getByRole('button', { name: '목록 반영하기' }).tap();
    await p.locator('#quoteTools').waitFor({ state: 'hidden' });
    await row.filter({ hasText: missing }).waitFor();
    const applied = await feedback();
    assert(applied.row, '견적표에 반영된 짐 행의 표시 누락');
    assert.equal(applied.price, amount !== (await price.innerText()), '금액 변동과 강조가 일치하지 않음');
    await p.reload();
    const revised = await row.innerText();
    assert.match(revised, /4도어/);
    assert.match(revised, /10kg/);
    assert(revised.includes(van ? '책상' : '에어컨'));
    if (!van) assert.match(revised, /8박스/);
    return revised;
  } catch (e) {
    console.error(van, await p.locator('dialog[open]').allTextContents());
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  const b = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const van of [false, true]) {
      const answer = await check(b, van);
      assert(answer.length);
      console.log(van ? '용달' : '포장', answer.replaceAll('\n', ' '));
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
