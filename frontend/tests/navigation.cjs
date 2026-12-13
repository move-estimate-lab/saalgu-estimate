const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const { chromium, webkit } = require(process.env.PW || 'playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await (process.env.WK ? webkit : chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  const p = await browser.newPage({
    viewport: { width: Number(process.env.WIDTH || 360), height: 700 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const l = (q) => p.locator(q).first(),
    tap = (q) => l(q).tap(),
    a = (k) => tap('[data-act=' + k + ']'),
    fill = (q, v) => l(q).fill(v);
  const snap = async (n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + '/nav-' + n + '.png', scale: 'css' });
  };
  async function focused(q) {
    await p.waitForFunction((selector) => document.activeElement.matches(selector), q);
  }
  async function reviewAndReturnToCarry() {
    await a('finishPackingInventory');
    await p.locator('#reviewPrice').waitFor();
    await p.goBack();
    await p.locator('[data-act=finishPackingInventory]').waitFor();
    await p.goBack();
    await p.locator('.quick-transport').waitFor();
  }
  async function dock(action) {
    await p.waitForTimeout(100);
    const point = await l('.dock-step [data-act=' + action + ']').evaluate((el) => {
      const r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      return { x, y, visible: r.bottom <= innerHeight + 1 && el.contains(document.elementFromPoint(x, y)) };
    });
    assert(point.visible, action + ' must be reachable without scrolling');
    await p.touchscreen.tap(point.x, point.y);
  }
  async function aligned() {
    const diffs = await p.evaluate(() =>
      Array.from(document.querySelectorAll('input[type=checkbox]'))
        .filter(
          (el) =>
            el.getClientRects().length &&
            (!document.querySelector('dialog[open]') || el.closest('dialog[open]')),
        )
        .map((el) => {
          const label = el.closest('label'),
            walk = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walk.nextNode())) if (node.textContent.trim()) break;
          const range = new Range();
          range.selectNodeContents(node);
          const text = range.getClientRects()[0],
            r = el.getBoundingClientRect();
          return {
            delta: Math.abs((r.top + r.bottom - text.top - text.bottom) / 2),
            height: label.getBoundingClientRect().height,
          };
        }),
    );
    assert(diffs.length);
    assert(
      diffs.every((v) => v.delta <= 2 && v.height >= 44),
      JSON.stringify(diffs),
    );
  }
  try {
    await p.goto(process.env.ORIGIN || 'http://127.0.0.1:48762');
    await tap('[data-value="11~20평"]');
    await tap('main [data-tool=compare]');
    await tap('#quoteTools [data-tool=close]');
    await tap('[data-value="포장이사"]');
    await focused('#staffChoices h2');
    await tap('.plan-recap > summary');
    await tap('.plan-recap [data-act=changeStaff]');
    await focused('#staffChoices h2');
    await tap('[data-value="필요 없어요"]');
    await focused('#staffChoices [aria-pressed=true]');
    await a('deferDate');
    await a('openAddressSearch');
    const search = p.getByRole('dialog', { name: '출발지 주소 검색' });
    await search.waitFor();
    await search.getByRole('button', { name: '주소 검색 닫기' }).tap();
    await selectTestApartment(p);
    await p.locator('[data-unit-address]').fill('101동');
    await p.locator('[data-unit-address]').press('Enter');
    await focused('[data-field=f0]');
    const scroll = () => p.evaluate(() => scrollY);
    const beforeFloor = await scroll();
    await openManualFloor(p);
    await fill('[data-field=f0]', '5');
    assert(Math.abs((await scroll()) - beforeFloor) < 3, 'building defaults must stay in view');
    await a('showCarry');
    await a('liftRide');
    await continueCarryDetails(p);
    await a('manualAddress');
    await focused('#manual');
    await fill('#manual', '서울 송파구 송파대로 570');
    await a('useManual');
    await focused('[data-unit-address]');
    await openManualFloor(p);
    await fill('[data-field=f1]', '1');
    await p.keyboard.type('2');
    assert.equal(await l('[data-field=f1]').inputValue(), '12');
    await focused('[data-field=f1]');
    await a('showCarry');
    assert(await l('[data-act=liftRide]').isVisible());
    assert(await l('[data-act=sky]').isVisible());
    await snap('carry');
    await a('stairsOnly');
    await continueCarryDetails(p);
    await p.goBack();
    assert.match(await l('.quick-transport [aria-pressed=true]').innerText(), /계단/);
    await a('unsureTransport');
    await reviewAndReturnToCarry();
    assert.equal(await p.getByText('운반 방법을 모르면 건물 정보로 입력').count(), 0);
    assert.equal(await l('[data-act=unsureTransport]').getAttribute('aria-pressed'), 'true');
    await a('liftRide');
    await reviewAndReturnToCarry();
    await a('stairsOnly');
    await continueCarryDetails(p);
    await a('finishPackingInventory');
    assert.doesNotMatch(await l('[data-act=transport1]').innerText(), /엘리베이터 없음|엘리베이터 있음/);
    await a('transport0');
    assert.equal(await p.locator('#building .history-summary, #tail [data-key=lift0], #tail [data-key=use0], #tail [data-act=otherTransport]').count(), 0);
    await a('cancelEdit');
    await focused('[data-act=transport0]');
    await a('transport1');
    await p.locator('[data-act=ladder]').tap();
    await continueCarryDetails(p);
    await focused('[data-act=transport1]');
    assert.match(await l('.review-route').innerText(), /사다리차/);
    assert(await l('.review-route').isVisible());
    await a('contactSection');
    await focused('[data-person=name]');
    assert.equal(await p.locator('dialog.callback[open]').count(),0);
    await tap('header [data-tool=more]');
    await tap('[data-tool=dialMenu]');
    await aligned();
    await tap('#shareDial');
    await snap('dial');
    await tap('dialog[open] [data-act=back]');
    await dock('jumpContact');
    await focused('[data-person=name]');
    const originalViewport = p.viewportSize();
    await p.setViewportSize({ ...originalViewport, height: 390 });
    await p.waitForFunction(
      () => {
        const field = document.activeElement.getBoundingClientRect();
        return (
          field.top >= document.querySelector('header').getBoundingClientRect().bottom &&
          field.bottom <= document.querySelector('.quote-dock').getBoundingClientRect().top
        );
      },
      null,
      { timeout: 3000 },
    );
    await p.setViewportSize(originalViewport);
    await fill('[data-person=name]', '예시 고객');
    await fill('[data-person=phone]', '010');
    await dock('jumpContact');
    await focused('[data-person=phone]');
    await l('.field-issue').waitFor();
    await fill('[data-person=phone]', '01000000000');
    await dock('reviewIssue');
    await focused('[data-required]');
    assert(!(await l('[data-required]').isChecked()));
    assert(!(await l('.individual').isVisible()));
    await a('terms');
    assert(await l('.individual').isVisible());
    await tap('.individual label');
    assert(await l('[data-required]').evaluate((e) => e.indeterminate));
    await aligned();
    await a('terms');
    await dock('reviewIssue');
    await focused('[data-consent=partner]');
    assert(!(await l('[data-consent=partner]').isChecked()));
    await snap('mixed');
    await tap('[data-required]');
    await tap('.review-options>summary');
    await tap('.optional summary');
    await aligned();
    await tap('.optional label');
    await snap('checked');
    await tap('.verify summary');
    await tap('[data-method=sms]');
    await focused('[data-code]');
    await fill('[data-code]', '1234');
    await a('verify');
    await focused('.verify summary');
    await dock('next');
    await focused('.receipt-status h1');
    await snap('done');
    if (process.env.RECEIPT_PREVIEW) {
      const html = await p.evaluate(() => {
        const body = document.querySelector('#app').cloneNode(true);
        const reset = body.querySelector('[data-act=reset]');
        reset.outerHTML =
          '<a href="http://127.0.0.1:48762/" class="go" style="display:grid;place-items:center;text-decoration:none">새 견적 알아보기</a>';
        return (
          '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>살구이사 신청 내역 예시</title>' +
          document.querySelector('style').outerHTML +
          body.outerHTML +
          '</html>'
        );
      });
      require('fs').writeFileSync(process.env.RECEIPT_PREVIEW, html);
    }
    await tap('.receipt-info summary');
    assert.match(await l('.receipt-info').innerText(), /사다리차/);
    await a('reset');
    await l('.welcome').waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'PASS visible dock taps, multi-digit floor, edit return, consent alignment, validation, authentication, receipt and reset',
    );
  } finally {
    await browser.close();
  }
})();
