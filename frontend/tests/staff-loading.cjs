// Isolated demo only. Create one fictional callback and delay the staff responses.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, CHROME, WK } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 390 }, isMobile: true, hasTouch: true,
      serviceWorkers: 'block', reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let releaseList, releaseDetail, releaseLate, details = 0, lists = 0;
    const list = new Promise(resolve => { releaseList = resolve; });
    const detail = new Promise(resolve => { releaseDetail = resolve; });
    const late = new Promise(resolve => { releaseLate = resolve; });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname === '/api/staff') {
        if (!route.request().postDataJSON().id) {
          if (++lists === 1) {
            await list;
            return route.fulfill({ status: 503 });
          }
        } else {
          details++;
          if (details === 1) {
            await detail;
            return route.fulfill({ status: 503 });
          }
          if (details === 3) await late;
        }
      }
      return route.continue();
    });
    const el = q => page.locator(q + ':visible').first();
    const tap = q => el(q).tap();
    await page.goto(ORIGIN);
    await tap('[data-act=call]');
    await el('[data-person=name]').fill('가상 대기 확인');
    await el('[data-person=phone]').fill('01000000000');
    await el('[data-required]').check();
    await tap('[data-act=request]');
    const id = await el('.receipt-id span').innerText();
    await page.goto(ORIGIN + '/?staff#' + fs.readFileSync(STAFF_KEY, 'utf8').trim());
    await el('.staff-placeholder').waitFor();
    releaseList();
    await tap('[data-tool=staffList]');
    await el('#staffFilter').fill(id);
    await el('#staffFilter').blur();
    const row = el('.staff-row');
    await row.tap();
    await page.getByText('신청을 여는 중…').waitFor();
    const rect = await row.boundingBox();
    await page.touchscreen.tap(rect.x + 12, rect.y + 12);
    releaseDetail();
    await el('.staff-open-error').waitFor();
    assert.equal(details, 1);
    assert.equal(await el('#staffFilter').inputValue(), id);
    const retry = await row.boundingBox();
    assert(Math.abs(rect.height - retry.height) < 1);
    await row.tap();
    await el('.staff-brief').waitFor();
    await tap('[data-tool=staffList]');
    await row.tap();
    await page.getByText('신청을 여는 중…').waitFor();
    await tap('[data-tool=logout]');
    await el('#staffLogin').waitFor();
    const response = page.waitForResponse(r => r.url() === ORIGIN + '/api/staff');
    releaseLate();
    await (await response).finished();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert(await el('#staffLogin').isVisible());
    assert.equal(await page.locator('.staff-contact').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS initial list retry, duplicate taps, detail retry, lock during load');
  } finally {
    await browser.close();
  }
})();
