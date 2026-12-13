const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

exercise('split-work', async ({ page, viewport, shot, tap, at, act, press, packing, openCargo, finishCargo }) => {
  await packing();
  await openCargo();
  for (const [name, ...choices] of [
    ['세탁기', '워시타워'],
    ['책상', '기본 책상', '160cm'],
  ]) {
    await tap('[data-item-icon=' + name + ']');
    for (const label of choices) await press(label);
    await press('담기');
    await page.locator('#choiceSheet').waitFor({ state: 'hidden' });
  }
  await finishCargo();
  await press('큰 짐은 이게 전부예요');
  await act('chooseWork');
  const panel = at('#quoteTools');
  const group = (where, item) =>
    panel.locator('[data-work-stop=' + where + ']').getByRole('group', { name: item });
  const washer = group('origin', /^워시타워/);
  const desk = group('origin', /^책상\(160cm\)/);
  const install = group('destination', /^워시타워/);
  const pick = (group, name) => group.getByRole('radio', { name, exact: true }).check();
  const value = (group) => group.locator('input:checked').inputValue();
  await install.waitFor();
  assert.equal(await group('destination', /책상/).count(), 0);
  await shot('overview');
  if (viewport.height >= 480) {
    const body = panel.locator('.panel-body');
    const { y, height } = await body.boundingBox();
    for (const group of [washer, desk, install]) {
      const box = await group.boundingBox();
      assert(box.y >= y && box.y + box.height <= y + height + 1, 'all applicable choices visible at entry');
    }
    assert.equal(await body.evaluate((el) => el.scrollTop), 0);
  }
  await pick(washer, '분해 요청');
  await pick(desk, '직접 분해');
  await pick(install, '설치 요청');
  assert.equal(await value(washer), 'crew');
  assert.equal(await value(desk), 'self');
  await shot('both');
  assert.equal(await panel.locator('.panel-body').evaluate((el) => el.scrollTop), 0);
  await pick(install, '필요 없음');
  assert.equal(await value(washer), 'crew');
  assert.equal(await value(desk), 'self');
  await pick(washer, '미정');
  assert.equal(await value(install), 'none');
  await shot('separate');
  await press('작업 선택 완료');
  await at('[data-chat-question=looseItemStatus]').waitFor();
  await page.goBack();
  await at('[data-chat-question=itemWork]').waitFor();
  await shot('back');
  await act('chooseWork');
  await install.waitFor();
  assert.equal(await value(washer), 'unsure');
  assert.equal(await value(desk), 'self');
  assert.equal(await value(install), 'none');
  await pick(install, '설치 요청');
  await page.goBack();
  await panel.waitFor({ state: 'hidden' });
  await act('keepWork');
  await press('없어요');
  await at('.review-answers').waitFor();
  await page.reload();
  const summary = await at('.review-answers').innerText();
  assert.match(summary, /워시타워[\s\S]*분해 미정[\s\S]*설치 필요 없음/);
  assert.match(summary, /책상[\s\S]*직접 분해/);
  const excluded = await at('.excluded-cost').innerText();
  assert.match(excluded, /분해비/);
  assert.doesNotMatch(excluded, /설치비/);
  await shot('review');
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
