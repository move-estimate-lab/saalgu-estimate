// Operate only on a fresh synthetic case inserted by backend/tests/seed-review.py.
// There is deliberately no creation, authentication, booking or removal fallback.
const fs = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { ORIGIN, SHOTS, STAFF_KEY, STAFF_FIXTURE_ID, WK, CHROME, WIDTH = '390', HEIGHT = '800', PW } = process.env;

async function withStaffCase(task) {
  assert.equal(process.env.REVIEW_ONLY, '1');
  assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
  assert.match(STAFF_FIXTURE_ID, /^demo-check-[a-z0-9-]+$/);
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  const ctx = await browser.newContext({
    viewport: { width: +WIDTH, height: +HEIGHT },
    isMobile: +WIDTH < 800,
    reducedMotion: process.env.MOTION === '1' ? 'no-preference' : 'reduce',
    hasTouch: true,
    serviceWorkers: 'block',
    locale: 'ko-KR',
  });
  ctx.setDefaultTimeout(6500);
  const errors = [];
  const open = async () => {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(ORIGIN);
    await p.evaluate((value) => sessionStorage.setItem('staffKey', value), key);
    await p.goto(ORIGIN + '/?staff&case=' + STAFF_FIXTURE_ID);
    await p.locator('.case-checks').waitFor();
    return p;
  };
  let p;
  try {
    await ctx.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== ORIGIN) return r.abort();
      if (u.pathname === '/api/address-search') return r.fulfill({ json: { provider: 'postcode' } });
      if (
        u.pathname.startsWith('/api/') &&
        !['/api/staff', '/api/review', '/api/answer', '/api/preview', '/api/buildings'].includes(u.pathname)
      ) {
        errors.push(u.pathname);
        return r.abort();
      }
      return r.continue();
    });
    const read = async () => {
      const res = await ctx.request.post(ORIGIN + '/api/staff', {
        headers: { Origin: ORIGIN },
        data: { id: STAFF_FIXTURE_ID, key },
      });
      assert(res.ok());
      return res.json();
    };
    p = await open();
    const shot = async (name) => {
      await p.waitForTimeout(240);
      await p.screenshot({ path: join(SHOTS, name + '.png') });
    };
    const checks = p.locator('.case-checks');
    await checks.scrollIntoViewIfNeeded();
    await shot('initial');
    await task({ p, checks, read, open, shot });
    assert.deepEqual(errors, []);
  } catch (e) {
    await p?.screenshot({ path: join(SHOTS, 'failure.png') }).catch(() => {});
    throw e;
  } finally {
    await browser.close();
  }
}
module.exports = { withStaffCase };
