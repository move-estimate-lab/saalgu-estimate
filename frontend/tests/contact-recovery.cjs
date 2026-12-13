const {deferFloorAndCarry} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Isolated demo only. The first submission fails locally, then the same form is retried.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, CHROME, WK } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const call of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 320, height: 390 }, isMobile: true, hasTouch: true,
        reducedMotion: 'reduce', serviceWorkers: 'block',
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      let attempts = 0, failFirst;
      const delay = new Promise(resolve => { failFirst = resolve; });
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN) return route.abort();
        if (url.pathname === '/api/submit' && ++attempts === 1) return delay.then(() => route.fulfill({ status: 503 }));
        return route.continue();
      });
      const el = q => page.locator(q + ':visible').first();
      const tap = q => el(q).tap();
      const act = name => tap('[data-act=' + name + ']');
      const submit = call ? 'dialog [data-act=request]' : '.dock-step button';
      const first = '[data-consent=contact]', second = '[data-consent=partner]';
      const position = q => el(q).evaluate(node => {
        const root = node.closest('dialog') || document.documentElement;
        return node.getBoundingClientRect().top - root.getBoundingClientRect().top +
          (root.tagName === 'DIALOG' ? root.querySelector('.sheet-body').scrollTop : 0);
      });
      async function visible(q, focused = false) {
        await page.waitForFunction(({ q, focused }) => {
          const node = [...document.querySelectorAll(q)].find(n => n.getClientRects().length);
          if (!node || (focused && document.activeElement !== node)) return false;
          const r = node.getBoundingClientRect();
          return [r.top + 1, r.bottom - 1].every(y => node.contains(document.elementFromPoint(r.left + r.width / 2, y)));
        }, { q, focused });
      }
      await page.goto(ORIGIN);
      if (call) await act('call');
      else {
        await tap('[data-value="11~20평"]');
        await tap('[data-value="포장이사"]');
        await act('deferDate');
        await act('manualAddress');
        await el('#manual').fill('서울 마포구'); await act('useManual');
        await openManualFloor(page);
        await deferFloorAndCarry(page);
        await act('pending');
        await act('contactSection');
      }
      await el('[data-person=name]').fill('가상 고객');
      await el('[data-person=phone]').fill('01000000000');
      await act('terms');
      await tap(second);
      const initial = await position(second);
      await tap(submit);
      await visible(first, true);
      assert.equal(await el(first).getAttribute('aria-invalid'), 'true');
      assert(Math.abs(await position(second) - initial) < 1);
      await tap(first);
      assert.equal(await el(first).getAttribute('aria-invalid'), null);
      await tap(second);
      await tap('.individual details summary');
      await tap(submit);
      await visible(second, true);
      await tap(second);
      await tap((call ? '.call-options' : '.review-options') + '>summary');
      await tap('.verify>summary');
      await tap('[data-method=sms]');
      await el('[data-code]').fill('0000');
      await el('[data-code]').press('Enter');
      assert.equal(await el('[data-code]').getAttribute('aria-invalid'), 'true');
      await tap('.verify>summary');
      await tap(submit);
      await visible('[data-code]', true);
      await visible('[data-act=verify]');
      await el('[data-code]').fill('1234');
      await el('[data-code]').press('Enter');
      await page.locator('.auth-reset').filter({ hasText: '완료' }).waitFor();
      const verified = await position(second);
      await el('[data-person=name]').fill('수정한 가상 고객');
      assert(Math.abs(await position(second) - verified) < 1);
      await el(submit).scrollIntoViewIfNeeded();
      const ready = await el(submit).boundingBox();
      await tap(submit);
      await page.getByText('접수 중…', { exact: true }).waitFor();
      assert(await el('[data-person=name]').evaluate(input => !!input.closest('[inert]')));
      await page.touchscreen.tap(ready.x + ready.width / 2, ready.y + ready.height / 2);
      failFirst();
      await visible('.err:not(:empty)');
      await visible(submit, true);
      assert.equal(attempts, 1);
      assert(!(await el('[data-person=name]').evaluate(input => !!input.closest('[inert]'))));
      const retry = await el(submit).boundingBox();
      assert(Math.abs(retry.y - ready.y) < 1, JSON.stringify({ ready, retry }));
      await tap(submit);
      const id = await el('.receipt-id span').innerText();
      assert.equal(attempts, 2);
      await tap('.receipt-info > summary');
      assert.match(await el('.receipt-info').innerText(), /수정한 가상 고객[\s\S]*인증 없이 신청/);
      const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
      await page.goto(ORIGIN + '/?staff#' + key);
      await page.locator('.staff-row').filter({ hasText: id }).tap();
      assert.match(await page.locator('.case-person').innerText(), /수정한 가상 고객/);
      const response = await page.request.post(ORIGIN + '/api/staff', {headers:{Origin:ORIGIN}, data:{id:new URL(page.url()).searchParams.get('case'),key}});
      assert(response.ok());
      const saved = await response.json();
      assert.equal(saved.verification,'none');
      assert.equal(saved.demoVerified,false);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(call ? 'callback recovery PASS' : 'estimate recovery PASS');
    }
  } finally {
    await browser.close();
  }
})();
