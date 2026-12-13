const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

exercise('archive', async ({ page, shot, tap, act, press, at, packing, finishCargo }) => {
  const sheet = page.locator('dialog[data-estimate-sheet][open]');
  const review = page.locator('.review-answers');
  const count = () => at('[aria-label="잔짐 예상 박스 수"]');
  const library = page.locator('#quoteTools[open]');
  const cards = library.locator('.saved-plans .saved-item');
  const checkPacking = async (number) => {
    await review
      .getByText(new RegExp('약 ' + number + '박스'))
      .first()
      .waitFor();
    await shot('restored-' + number);
  };
  async function service(kind) {
    await review.locator('[data-act=editService]').first().tap();
    await sheet.locator('[data-value="' + kind + '"]').tap();
    await sheet.locator('button[form][type=submit]').tap();
    await sheet.waitFor({ state: 'hidden' });
    await review.waitFor();
  }
  async function saveHalf() {
    await service('반포장이사');
    await review
      .getByText(/반포장이사/)
      .first()
      .waitFor();
    assert.doesNotMatch(await review.innerText(), /약 [49]박스/);
    await press('이 기기에 저장');
    await at('[data-tool=savedLibrary]').waitFor();
  }
  await packing();
  await act('confirmChatItems');
  await count().fill('4');
  await count().press('Enter');
  await checkPacking(4);
  await saveHalf();
  await service('포장이사');
  await checkPacking(4);
  await tap('[data-review-inventory] button');
  await tap('[data-panel-packing] summary');
  await count().fill('9');
  await finishCargo();
  await checkPacking(9);
  await saveHalf();
  await page.reload();
  await tap('[data-tool=savedLibrary]');
  await cards.first().waitFor();
  assert.equal(await cards.count(), 2);
  await shot('library');
  for (const number of [9, 4]) {
    const card = cards.filter({ hasText: new RegExp('약 ' + number + '박스') });
    assert.equal(await card.count(), 1);
    await card.scrollIntoViewIfNeeded();
    await shot('version-' + number);
    const actions = await card.locator('.plan-actions button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return { y: rect.y, height: rect.height, fits: button.clientWidth >= button.scrollWidth - 1 };
      }),
    );
    assert.equal(actions.length, 3);
    assert(actions.every((v) => v.fits && v.height >= 44 && v.y === actions[0].y));
  }
  // The local recovery hint should not appear as a current charge.
  const oldest = cards.filter({ hasText: /약 4박스/ });
  await oldest.getByRole('button', { name: '나란히 비교' }).tap();
  await library.getByRole('button', { name: '저장본으로 이어서 작성' }).waitFor();
  assert.doesNotMatch(await library.innerText(), /약 [49]박스/);
  await shot('comparison');
  await page.goBack();
  const archive = () => page.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1')));
  const before = await archive();
  await oldest.getByRole('button', { name: '불러오기' }).tap();
  await library.waitFor({ state: 'hidden' });
  assert.deepEqual(await archive(), before, 'A restore must not re-date the estimate it just left');
  await service('포장이사');
  await checkPacking(4);
  await shot('original');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
