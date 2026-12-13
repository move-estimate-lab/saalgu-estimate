const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

exercise('inventory-footer', async ({ page, at, act, tap, press, shot, packing, openCargo, finishCargo }) => {
  await page.route('**/api/preview', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fallback().catch(() => {});
  });
  await packing();
  await openCargo();
  const panel = at('#quoteTools');
  for (const [name, ...answers] of [
    ['세탁기', '워시타워'],
    ...['160cm', '180cm', '200cm', '140cm'].map((size) => ['책상', '기본 책상', size]),
  ]) {
    await tap('[data-item-icon=' + name + ']');
    for (const answer of answers) await press(answer);
    await press('담기');
    await page.locator('#choiceSheet').waitFor({ state: 'hidden' });
  }
  await finishCargo();
  await act('chooseWork');
  const body = panel.locator('.panel-body');
  const desk = panel.getByRole('group', { name: /책상\(140cm\) 출발지 분해/ });
  const washer = panel.getByRole('group', { name: /워시타워 도착지 설치/ });
  await washer.waitFor();
  await body.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(350);
  await panel.evaluate((dialog) => {
    const list = dialog.querySelector('.panel-body');
    const footer = dialog.querySelector('.panel-footer');
    const submit = footer.querySelector('[data-tool=confirmItems]');
    const row = list.querySelector('[data-item-work=install]');
    const heading = list.querySelector('[data-work-stop=destination] h3');
    const samples = [];
    let frame;
    const sample = () => {
      samples.push([
        footer.getBoundingClientRect().top,
        submit.getBoundingClientRect().top,
        list.scrollTop,
        row.getBoundingClientRect().top,
        heading.getBoundingClientRect().top,
        dialog.getBoundingClientRect().bottom - submit.getBoundingClientRect().bottom,
      ]);
      frame = requestAnimationFrame(sample);
    };
    sample();
    window.readMotion = () => {
      cancelAnimationFrame(frame);
      return samples[0].map((_, i) => {
        const values = samples.map((row) => row[i]);
        return [Math.min(...values), Math.max(...values)];
      });
    };
  });
  // Tap the point a user sees. Locator clicks can scroll a hidden button into view.
  async function pick(group, label) {
    const choice = group.getByRole('radio', { name: label, exact: true });
    const rect = await choice.locator('..').boundingBox();
    assert(rect && rect.height >= 44 && rect.width >= 44, 'native label tap target ' + JSON.stringify(rect));
    await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
    assert(await choice.isChecked(), label);
    await page.waitForTimeout(360);
  }
  await pick(desk, '분해 요청');
  for (const label of ['설치 요청', '미정', '필요 없음', '설치 요청']) await pick(washer, label);
  assert(await desk.getByRole('radio', { name: '분해 요청' }).isChecked());
  const recorded = await page.evaluate(() => window.readMotion());
  for (const [min, max] of recorded) assert(max - min <= 1, JSON.stringify(recorded));
  assert(recorded.at(-1)[0] >= 8, 'bottom clearance');
  console.log('Footer, action, scroll, installation, heading, inset', JSON.stringify(recorded));
  await shot('both');
  await press('작업 선택 완료');
  const reply = at('[data-chat-reply=itemWork]');
  assert.match(await reply.innerText(), /출발지 · 분해 요청 1개[\s\S]*도착지 · 설치 요청 1개/);
  await shot('replied');
  // A partially answered question should reopen with the chosen rows as well.
  await page.goBack();
  await at('[data-chat-question=itemWork]').waitFor();
  await page.reload();
  await act('chooseWork');
  assert(await washer.getByRole('radio', { name: '설치 요청' }).isChecked());
  assert(await desk.getByRole('radio', { name: '분해 요청' }).isChecked());
  assert.equal(await panel.locator('input[data-item-work]:checked').count(), 2);
  await press('작업 선택 완료');
  await reply.waitFor();
  // Removing an earlier item in the list must not shift work onto its neighbour.
  await tap('[data-chat-edit=chatItems]');
  await panel.locator('[data-tool=deleteItem]').first().tap();
  await panel.locator('summary').filter({ hasText: '분해' }).tap();
  assert.equal(await washer.count(), 0);
  assert(await desk.getByRole('radio', { name: '분해 요청' }).isChecked());
  await desk.getByRole('radio', { name: '직접 분해' }).check();
  assert.equal(await panel.locator('input[data-item-work]:checked').count(), 1);
  await shot('removed');
  await page.goBack();
  await panel.waitFor({ state: 'hidden' });
  assert.match(await reply.innerText(), /도착지 · 설치 요청 1개/);
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
