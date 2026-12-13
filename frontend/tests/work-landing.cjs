// Five departure tasks but a single installation. The last stop should fit
// without hiding the item that owns an earlier row or stretching one choice.
const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

async function visibleTap(page, control) {
  const point = await control.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  });
  assert(point, 'action is covered');
  await page.touchscreen.tap(point.x, point.y);
}

async function read(page) {
  return page.locator('#quoteTools[open]').evaluate((dialog) => {
    const panel = dialog.querySelector('.panel-body').getBoundingClientRect();
    const stop = (side) => dialog.querySelector('[data-work-stop=' + side + ']');
    const origin = stop('origin'),
      arrival = stop('destination');
    const heading = origin.querySelector('h3').getBoundingClientRect();
    const target = arrival.querySelector('h3').getBoundingClientRect();
    const row = arrival.querySelector('.work-options').getBoundingClientRect();
    const first = [...origin.querySelectorAll('.work-options')]
      .map((item) => item.getBoundingClientRect())
      .find((box) => box.bottom > Math.max(heading.bottom, panel.top) + 1);
    return {
      clipped: first && first.top < Math.max(panel.top, heading.bottom) - 1,
      item: row.top,
      visible: target.top >= panel.top - 1 && row.bottom <= panel.bottom + 1,
      gap: row.top - target.bottom,
      footer: dialog.querySelector('.panel-footer').getBoundingClientRect().top,
      heading: target.top,
    };
  });
}

exercise('work-landing', async ({ page, at, tap, press, act, packing, shot, openCargo, finishCargo }) => {
  await packing();
  await openCargo();
  const desks = ['140cm', '160cm', '180cm', '200cm'].map((size) => ['책상', '기본 책상', size]);
  for (const [name, ...choices] of [['세탁기', '워시타워'], ...desks]) {
    await tap('[data-item-icon=' + name + ']');
    for (const choice of choices) await press(choice);
    await press('담기');
    await page.locator('#choiceSheet').waitFor({ state: 'hidden' });
  }
  await finishCargo();
  await act('chooseWork');
  await shot('before');
  const panel = at('#quoteTools');
  const footer = panel.locator('.panel-footer button.go');
  const arrival = panel.locator('[data-work-stop=destination]');
  const install = arrival.getByRole('radio', { name: '설치 요청', exact: true });
  const initial = await read(page);
  if (!initial.visible) {
    assert.match(await footer.innerText(), /도착지 설치 보기/);
    await visibleTap(page, footer);
    await panel.getByRole('button', { name: '작업 선택 완료' }).waitFor();
  }
  await page.waitForTimeout(450);
  await shot('arrival');
  const landed = await read(page);
  assert(landed.visible && !landed.clipped && landed.gap <= 50, JSON.stringify(landed));
  await visibleTap(page, install.locator('..'));
  await shot('selected');
  assert(await install.isChecked());
  assert.deepEqual(await read(page), landed);
  await page.reload();
  await arrival.waitFor();
  await page.waitForTimeout(320);
  await shot('restored');
  const returned = await read(page);
  assert(await install.isChecked());
  assert(await install.evaluate(input => document.activeElement === input), 'restore focus on the installation choice');
  assert(
    returned.visible && !returned.clipped && Math.abs(returned.item - landed.item) <= 1,
    JSON.stringify({ landed, returned }),
  );
  assert.match(await footer.innerText(), /작업 선택 완료/);
  await visibleTap(page, footer);
  await at('[data-chat-reply=itemWork]').waitFor();
  console.log(
    'After selecting and reloading, installation gap and offset',
    landed.gap,
    returned.item - landed.item,
  );
});
