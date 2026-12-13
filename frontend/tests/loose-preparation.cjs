const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

exercise('loose', async ({ page, shot, tap, at, press, act, packing, position, finishCargo }) => {
  await packing();
  await act('confirmChatItems');
  const reply = '[data-chat-question=looseItemStatus]';
  const modal = '[data-sheet=looseBreakdown]';
  const field = (name) => at('[data-loose-counts] [name="' + name + '"]');
  const form = at(modal);
  await at(reply).waitFor();
  await shot('prompt');
  const initialTop = await position(reply);
  await act('countLoose');
  await field('packed').fill('4');
  await page.goBack();
  await form.waitFor({ state: 'hidden' });
  await at(reply).waitFor();
  assert(Math.abs(initialTop - (await position(reply))) <= 1);
  await act('countLoose');
  assert.equal(await field('packed').inputValue(), '');
  await page.waitForTimeout(240);
  const heading = await position('#sheetTitle');
  const preset = await position('[data-loose-counts] fieldset button');
  await field('packed').fill('0');
  await press('옷장 늘리기');
  await press('옷장 늘리기');
  await press('책장 늘리기');
  const button = await position(modal + ' [type=submit]');
  await press('책장 늘리기');
  assert(Math.abs((await position(modal + ' [type=submit]')) - button) <= 1);
  await shot('room');
  await press('박스 수');
  await field('toPack').fill('0');
  assert(Math.abs(heading - (await position('#sheetTitle'))) <= 1);
  assert(Math.abs(preset - (await position('[data-loose-counts] fieldset button'))) <= 1);
  await press('옷장·책장 등');
  assert.equal(await field('wardrobe').inputValue(), '2');
  await press('적용');
  const answers = page.locator('.review-answers');
  await answers.waitFor();
  await shot('review');
  assert.match(await answers.innerText(), /이미 포장 0박스 · 옷장 2칸 · 책장 2단/);
  await tap('#reviewQuestions summary');
  assert.equal(
    await at('#reviewQuestions')
      .getByRole('button', { name: /잔짐.*수정/ })
      .count(),
    0,
  );
  assert.match(await at('#reviewQuestions').innerText(), /수납공간 기준/);
  await tap('#reviewQuestions summary');
  await press('이 기기에 저장');
  await at('[data-tool=savedLibrary]').waitFor();
  await page.reload();
  await answers.waitFor();
  const open = async () => {
    await tap('[data-review-inventory] button');
    await tap('[data-panel-packing] summary');
    await field('packed').waitFor();
  };
  await open();
  assert.equal(await field('wardrobe').inputValue(), '2');
  assert.equal(await field('shelves').inputValue(), '2');
  await press('박스 수');
  assert.equal(await field('toPack').inputValue(), '');
  await field('toPack').fill('121');
  const total = page.locator('.inventory-total');
  await total
    .getByText(/147~186만 원/)
    .first()
    .waitFor();
  await shot('repriced');
  await page.goBack();
  await total.waitFor({ state: 'hidden' });
  await answers.waitFor();
  assert.match(await answers.innerText(), /옷장 2칸 · 책장 2단/);
  await open();
  await press('박스 수');
  await field('toPack').fill('0');
  await finishCargo();
  await answers.waitFor();
  assert.match(await answers.innerText(), /잔짐 · 없어요/);
  await shot('zero');
  const plans = await page.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1')));
  assert.deepEqual(plans[0].data.looseBreakdown, { packed: 0, wardrobe: 2, shelves: 2 });
  assert.equal(plans[0].data.looseBoxCount, undefined);
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
