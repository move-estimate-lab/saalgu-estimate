// The default conversation suite stops before intake. Authenticated integration
// tests require explicitly named scripts and an isolated server.
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
const hybrid = [
  'hybrid-entry',
  'review-continuity',
  'review-recalculation',
  'review-resume',
  'short-screen',
  'keyboard-conversation',
  'new-estimate',
  'saved-variants',
  'estimate-switch',
  'size-history',
  'account-contact-session',
  'contact-viewport',
  'chat-answer-edit',
  'chat-address-entry',
  'address-dialog-layout',
  'address-search-provider',
  'address-directory',
  'van-route-summary',
  'chat-comparison',
  'chat-cargo-review',
  'inventory-tap-position',
  'photo-recovery',
  'long-inventory',
  'chat-packing-turns',
  'catalog-coverage',
  'catalog-scroll',
  'inventory-step-back',
  'partial-inventory',
  'loose-preparation',
  'work-choices',
  'split-work',
  'work-destination',
  'work-landing',
  'inventory-footer',
  'resume-preparation',
  'chat-storage-edit',
  'chat-storage-keyboard',
  'storage-time-chat',
  'chat-panel-edits',
  'chat-feedback',
  'floor-choices',
  'feature-queries',
  'price-recovery',
  'shared-feedback',
  'chat-stop-answers',
  'chat-scroll',
  'chat-reading',
  'chat-turn-motion',
  'chat-return',
  'uncertain-estimate',
  'quote-clarity',
  'van-price-return',
  'van-trip-return',
  'van-help-review',
];
const reviewSuites = new Set([...hybrid, 'visible-journeys', 'customer-spectrum']);
const cases = !args.length || (args.length === 1 && args[0] === '--hybrid') ? hybrid : args;
if (!cases.every((name) => /^[a-z0-9-]+$/.test(name))) throw Error('Expected --hybrid or test script names');
if (
  !process.env.ORIGIN ||
  !['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env.ORIGIN).hostname)
)
  throw Error('Set ORIGIN to an isolated local server.');
if (cases.some((name) => !reviewSuites.has(name)) && !process.env.STAFF_KEY)
  throw Error('Set STAFF_KEY for authenticated tests on an isolated server.');
const env = { ...process.env, PW: process.env.PW || require.resolve('playwright') };
if (env.BROWSER === 'webkit' && !env.WK) env.WK = require('playwright').webkit.executablePath();
for (const name of cases) {
  const scoped = reviewSuites.has(name) ? { ...env, REVIEW_ONLY: '1', SURFACES: 'C', STAFF_KEY: '' } : env;
  const result = spawnSync(process.execPath, [require.resolve('./' + name + '.cjs')], {
    env: scoped,
    stdio: 'inherit',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(name + ' passed');
}
