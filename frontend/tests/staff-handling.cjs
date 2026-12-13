// Exercise persisted review markers on the preloaded staff record only.
const { withStaffCase } = require('./support/staff-case.cjs');
const assert = require('node:assert/strict');

withStaffCase(async ({ p, read, checks, shot }) => {
  const panel = p.locator('.case-edit-panel[open]');
  const list = () => p.getByRole('button', { name: '짐 목록 수정', exact: true }).click();
  const save = async () => {
    await panel.getByRole('button', { name: '짐 목록 저장', exact: true }).click();
    await panel.waitFor({ state: 'hidden' });
  };
  const action = (name) => panel.getByRole('button', { name, exact: true });
  const original = await read();
  await list();
  await panel.locator('.add-item button').tap();
  const picker = p.locator('#choiceSheet');
  await picker.getByRole('searchbox').fill('에어컨');
  const pick = (name) => picker.getByRole('button', { name, exact: true }).tap();
  await pick('에어컨');
  await pick('시스템에어컨');
  await pick('담기');
  await picker.waitFor({ state: 'hidden' });
  await save();
  const box = checks.getByRole('checkbox', { name: /시스템에어컨.*별도 견적/ });
  const [response] = await Promise.all([
    p.waitForResponse((r) => new URL(r.url()).pathname === '/api/review'),
    box.click(),
  ]);
  assert(response.ok());
  await checks.locator('[aria-busy=false]').waitFor();
  assert((await read()).reviewed.includes('@handling/2'));
  await list();
  await action('세탁기 늘리기').tap();
  await save();
  assert(await box.isChecked());
  await list();
  await action('책상 삭제').tap();
  await save();
  await p.reload();
  assert(await box.isChecked());
  assert((await read()).reviewed.includes('@handling/1'));
  await box.scrollIntoViewIfNeeded();
  await shot('same-after-removal');
  await list();
  await action('에어컨 늘리기').tap();
  await panel.getByRole('button', { name: '닫기', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
  assert(await box.isChecked());
  await list();
  await action('에어컨 늘리기').tap();
  await save();
  assert.equal(await box.isChecked(), false);
  const final = await read();
  assert(!final.reviewed.some((item) => item.startsWith('@handling/')));
  assert.deepEqual(final.inventory, original.inventory);
  assert.equal(final.consultation.changes.inventory[1].count, 2);
  await box.scrollIntoViewIfNeeded();
  await shot('changed');
  console.log('PASS separate item, another quantity edit, deletion, reload, cancel and changed quantity');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
