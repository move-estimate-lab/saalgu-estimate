// Local test runner. No intake, external dial, authentication or payment.
const { scenarios } = require('./support/customer-tasks.cjs');
const { runTask } = require('./support/task-browser.cjs');
const { join } = require('node:path');
const { writeFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS, PROFILES, SIZES } = process.env;
const sizes = (SIZES || '320x480,320x568,390x800').split(',').map((size) => {
  const [width, height] = size.split('x').map(Number);
  return { width, height };
});
const selected = PROFILES ? PROFILES.split(',') : scenarios.map((task) => task.id);
assert(selected.length && selected.every((id) => scenarios.some((task) => id === task.id)));
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  const results = [];
  try {
    for (const viewport of sizes)
      for (const scenario of scenarios.filter((s) => selected.includes(s.id))) {
        const row = await runTask(browser, {
          url: new URL('/', ORIGIN),
          scenario,
          viewport,
          out: SHOTS,
        });
        results.push(row);
        console.log(
          row.id,
          row.observations?.some((f) => !f.recorded) ? '미수집' : row.status,
          row.taps,
          row.blocked || '',
          (row.facts || [])
            .filter((f) => !f.recorded)
            .map((f) => f.label)
            .join(','),
          (row.observations || [])
            .filter((f) => !f.recorded)
            .map((f) => '미수집 ' + f.label)
            .join(','),
          row.errors[0] || '',
        );
      }
    if (SHOTS) writeFileSync(join(SHOTS, 'tasks.json'), JSON.stringify(results, null, 2));
    assert(results.length, 'No matching tasks');
    const issues = results.filter((r) => r.errors.length || r.status !== 'passed');
    const partial = results.filter((r) => r.observations?.some((f) => !f.recorded));
    const met = results.filter((r) => !issues.includes(r) && !partial.includes(r));
    console.log('목표 조건 반영', met.length, '/', results.length, '· 입력 경로만 노출', partial.length);
    if (issues.length) throw Error(issues.length + ' of ' + results.length + ' tasks require review');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
