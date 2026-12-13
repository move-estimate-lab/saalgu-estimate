// Resolve the browser package from its actual file list. A development
// symlink alone cannot catch a missing JSON contract or leaked worker module.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import manifest from '../package.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const [plan] = JSON.parse(
  execFileSync('npm', ['pack', '--dry-run', '--ignore-scripts', '--offline', '--json'], {
    cwd: root, encoding: 'utf8',
  }),
);
const work = mkdtempSync(join(tmpdir(), 'estimate-browser-contract-'));
try {
  const installed = join(work, 'node_modules', manifest.name);
  const require = createRequire(join(work, 'consumer.cjs'));
  for (const { path } of plan.files) {
    assert(!path.startsWith('move_estimate/') && !path.endsWith('.py'), path);
    assert(!['quote/validate.mjs','quote/booking.mjs','worker.mjs'].includes(path), path);
    const destination = join(installed, path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(root, path), destination);
  }
  for (const key of Object.keys(manifest.exports)) {
    const entry = require(manifest.name + key.slice(1));
    for (const name of ['applyBookingTariff','validateConditions','prepareConditions'])
      assert(!(name in entry), name);
  }
  assert.throws(() => require(manifest.name + '/quote/booking.mjs'), {code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
  const sample = require(manifest.name).priceEstimate({size:'11~20평', type:'포장이사'});
  assert(sample.low > 0 && sample.low <= sample.high && !('fixedAmount' in sample));
  console.log('PASS browser package', plan.files.length, 'files,', Object.keys(manifest.exports).length, 'public entries');
} finally {
  rmSync(work, { recursive: true, force: true });
}
