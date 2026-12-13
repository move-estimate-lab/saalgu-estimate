const { withStaffCase } = require('./support/staff-case.cjs');
const assert = require('node:assert/strict');
withStaffCase(async ({ p, read, open, shot, checks }) => {
  const box = (where, subject) =>
    where.locator('.case-checks').getByRole('checkbox', { name: subject, exact: true });
  const manual = '출발지 직접 입력 주소 확인',
    carry = '도착지 운반 방법',
    spec = '세탁기 종류 (8kg)',
    route = '실제 이동 경로와 거리 비용';
  const verify = async (where, label, expected) =>
    assert.equal(await box(where, label).isChecked(), expected, label);
  const toggle = async (where, label) => {
    const target = box(where, label);
    await target.scrollIntoViewIfNeeded();
    const bounds = await target.boundingBox();
    const [response] = await Promise.all([
      where.waitForResponse((r) => new URL(r.url()).pathname === '/api/review'),
      target.click(),
    ]);
    assert(response.ok());
    await where.locator('.case-checks [aria-busy=false]').waitFor();
    const moved = await target.boundingBox();
    assert(Math.abs(bounds.y - moved.y) < 1.5, label + ' moved ' + bounds.y + ' -> ' + moved.y);
    return response.json();
  };
  await verify(p, manual, true);
  await verify(p, carry, false);
  assert((await toggle(p, carry)).includes('@transport1'));
  await verify(p, carry, true);
  await toggle(p, spec);
  await verify(p, spec, true);
  await p.reload();
  await verify(p, manual, true);
  await verify(p, carry, true);
  await verify(p, spec, true);
  await checks.scrollIntoViewIfNeeded();
  await shot('restored');
  const stale = await open();
  await verify(stale, manual, true);
  const dialog = p.locator('.case-edit-panel[open]');
  const openDialog = async () => {
    await p.getByRole('button', { name: '도착지 운반 수정', exact: true }).click();
    await dialog.waitFor();
  };
  const memo = dialog.getByLabel('운반 메모', { exact: true });
  const close = () => dialog.waitFor({ state: 'hidden' });
  const save = async () => {
    await dialog.getByRole('button', { name: '운반 조건 저장', exact: true }).click();
    await close();
  };
  await openDialog();
  await memo.fill('취소한 메모');
  await dialog.getByRole('button', { name: '닫기', exact: true }).click();
  await close();
  await verify(p, carry, true);
  await openDialog();
  assert.equal(await memo.inputValue(), '');
  await memo.fill('도착지 운반 방식 재확인');
  await save();
  await verify(p, manual, true);
  await verify(p, spec, true);
  await verify(p, carry, false);
  await checks.scrollIntoViewIfNeeded();
  await shot('afterEdit');
  assert.equal((await toggle(stale, route)).conflict, true);
  await stale.locator('.case-checks [role=alert]').waitFor();
  await verify(stale, route, false);
  await stale.close();
  await openDialog();
  await dialog.locator('.carry').filter({ hasText: '엘리베이터' }).click();
  await save();
  assert.equal(await box(p, carry).count(), 0);
  await verify(p, spec, true);
  await verify(p, manual, true);
  await checks.scrollIntoViewIfNeeded();
  await shot('resolved');
  await p.getByRole('link', { name: '상담 전', exact: true }).click();
  await verify(p, spec, true);
  assert.equal(await box(p, carry).count(), 0);
  await p.getByRole('link', { name: '상담 후', exact: true }).click();
  await toggle(p, spec);
  await verify(p, spec, false);
  await p.reload();
  await verify(p, spec, false);
  await verify(p, route, false);
  await verify(p, manual, true);
  assert.equal(await box(p, carry).count(), 0);
  const final = await read();
  assert.deepEqual(final.reviewed, [manual]);
  assert.equal(final.way1, '상담 후 결정');
  assert.equal(final.consultation.changes.way1, '엘리베이터');
  assert.equal(final.consultation.revision, 2);
  assert.equal(final.consultation.changes.n1, '도착지 운반 방식 재확인');
  console.log('Reload, undo, unchanged answers, scoped invalidation, cancellation, stale tab and original kept');
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
