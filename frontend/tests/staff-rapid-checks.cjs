// Delay the first write, as on a slow connection during a call. Requests
// are limited by withStaffCase to a local, preloaded synthetic record.
const { withStaffCase } = require('./support/staff-case.cjs');
const assert = require('node:assert/strict');

withStaffCase(async ({ p, read, checks, shot }) => {
  const question = (label) => checks.getByRole('checkbox', { name: label, exact: true });
  const carry = question('도착지 운반 방법');
  const spec = question('세탁기 종류 (8kg)');
  let release, seen;
  const gate = new Promise((done) => {
    release = done;
  });
  const first = new Promise((done) => {
    seen = done;
  });
  let count = 0;
  await p.route('**/api/review', async (route) => {
    count++;
    if (count === 1) {
      seen();
      await gate;
    }
    if (count === 3) return route.fulfill({ status: 503, json: { ok: false } });
    return route.continue();
  });
  try {
    await carry.click();
    await first;
    await spec.scrollIntoViewIfNeeded();
    const point = await spec.boundingBox();
    await p.touchscreen.tap(point.x + point.width / 2, point.y + point.height / 2);
    await shot('waiting');
    assert.equal(await carry.isChecked(), true);
    assert.equal(await spec.isChecked(), true);
    assert.equal(count, 1, 'wait to apply the next change in order');
  } finally {
    release();
  }
  await checks.locator('[aria-busy=false]').waitFor();
  assert.equal(count, 2);
  assert.deepEqual((await read()).reviewed.filter((key) => key.startsWith('@')).sort(), [
    '@spec/0',
    '@transport1',
  ]);
  await p.reload();
  assert((await carry.isChecked()) && (await spec.isChecked()));
  await spec.click();
  await checks.getByRole('alert').waitFor();
  await checks.locator('[aria-busy=false]').waitFor();
  assert((await spec.isChecked()) && (await carry.isChecked()), 'discard failed check only');
  await spec.click();
  await checks.locator('[aria-busy=false]').waitFor();
  assert.equal(await spec.isChecked(), false);
  assert.deepEqual(
    (await read()).reviewed.filter((key) => key.startsWith('@')),
    ['@transport1'],
  );
  console.log('PASS two rapid checks, reload, single failure rollback and retry');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
