// Run only against an isolated demo server. Creates synthetic requests.
const assert = require('node:assert/strict'),
  fs = require('fs'),
  pw = require(process.env.PW || 'playwright');
(async () => {
  const origin = process.env.ORIGIN;
  assert(origin && process.env.STAFF_KEY);
  const b = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const [role, width, height] of [
      ['note', 320, 640],
      ['guide', 360, 740],
      ['busy', 390, 844],
      ['empty', 360, 740],
      ['budget', 360, 740],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(4200);
      const l = (q) => p.locator(q).first(),
        tap = (q) => l(q).tap(),
        act = (k) => tap('[data-act=' + k + ']'),
        v = (k) => tap('[data-value="' + k + '"]');
      async function snap(n) {
        await p.waitForTimeout(240);
        assert(
          await p.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              [...document.querySelectorAll('dialog[open]')].every((d) => d.scrollWidth <= d.clientWidth + 1),
          ),
        );
        if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + role + n + '.png' });
      }
      await p.goto(origin);
      await snap('Start');
      if (role === 'guide' || role === 'budget') {
        await v('11~20평');
        await snap('Types');
        if (role === 'guide') {
          await tap('main [data-tool=compare]');
          await tap('#quoteTools [data-tool=guide]');
          for (const n of [0, 1]) await p.locator('.guide-answer').nth(n).tap();
          await tap('[data-tool=applyService]');
        } else {
          await v('포장이사');
        }
        await snap('Date');
        await tap('[data-act=deferDate]');
        await l('.address-search-trigger').waitFor();
        await snap('From');
      }
      if (role === 'guide') await tap('header [data-act=call]');
      else await act('call');
      await snap('Open');
      if (role === 'guide') {
        await act('callReview');
        assert.match(await l('.review-answers').innerText(), /반포장이사/);
        await act('returnToCall');
      }
      const memo = '서울시청에서 서울역까지 책상 한 개만 옮겨요. 직접 싣고 내려요.';
      if (role === 'note') {
        await tap('dialog .requests>summary');
        await l('dialog [data-field=requestNote]').fill(memo);
        await tap('dialog .requests>summary');
      }
      if (role === 'busy') {
        await act('callReview');
        await act('edit0');
        await tap('dialog [data-value="21~45평"]');
        await act('editService');
        await tap('[data-key=type][data-value=포장이사]');
        await tap('.dock-step [data-act=next]');
        await act('returnToCall');
        await l('[data-call=contactTime]').fill('이번 주 오후');
      }
      await l('dialog [data-person=name]').fill('가상 고객');
      await l('dialog [data-person=phone]').fill('01000000000');
      await tap('dialog [data-required]');
      await snap('Filled');
      await act('request');
      await l('.receipt-status').waitFor();
      await snap('Done');
      const receipt = await l('.receipt-sheet').innerText();
      if (role === 'note') {
        assert(receipt.includes(memo));
        assert(!receipt.includes('미입력'));
      }
      if (role === 'busy') assert.match(receipt, /21~45평 · 포장이사/);
      if (role === 'empty') assert(!receipt.includes('상담 때 결정'));
      const id = await l('.receipt-id span').innerText();
      await p.goto(origin + '/?staff#' + fs.readFileSync(process.env.STAFF_KEY, 'utf8').trim());
      await p.locator('.staff-row').filter({ hasText: id }).tap();
      await l('.workspace .staff-brief').waitFor();
      await snap('Staff');
      const staff = await l('.workspace').innerText();
      if (role === 'note') {
        assert(staff.includes(memo));
        assert(!staff.includes('입력되지 않은 내용'));
        await l('.staff-memo summary').tap();
        assert((await l('.staff-memo').innerText()).includes(memo));
        assert(await l('.staff-editor').isVisible());
      }
      if (role === 'guide') assert.match(staff, /반포장이사/);
      if (role === 'busy') assert.match(staff, /이번 주 오후/);
      assert.deepEqual(errors, []);
      await p.context().close();
      console.log(role, width, 'PASS');
    }
  } finally {
    await b.close();
  }
})();
