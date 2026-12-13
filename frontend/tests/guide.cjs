const {monthOnCalendar, chooseDate} = require('./calendar-field.cjs');
const {addFromList} = require('./add-cargo.cjs');
const { chromium, webkit } = require(process.env.PW || 'playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await (process.env.WK ? webkit : chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
  const p = await b.newPage({
    viewport: { width: Number(process.env.WIDTH || 360), height: 760 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: process.env.WK ? undefined : 'reduce',
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  const l = (q) => p.locator(q).first(),
    tap = (q) => l(q).tap(),
    t = (k) => tap('#quoteTools [data-tool=' + k + ']'),
    snap = async (n) => {
      await p.waitForTimeout(250);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png', scale: 'css' });
    };
  try {
    await p.goto(origin);
    await tap('[data-value="11~20평"]');
    await snap('choices');
    for (const [path, type] of [
      [[0, 1], '반포장이사'],
      [[1, 0], '단순 운송'],
      [[1, 1], '일반이사'],
    ]) {
      await tap('main [data-tool=compare]');
      await tap('#quoteTools [data-tool=guide]');
      for (const n of path) await p.locator('.guide-answer').nth(n).tap();
      assert.equal(await l('.guide-body h2').innerText(), type);
      await t('close');
    }
    await tap('main [data-tool=compare]');
    await tap('#quoteTools [data-tool=guide]');
    await snap('guide');
    await tap('.guide-answer');
    await tap('.guide-answer');
    assert.match(await l('.guide-body').innerText(), /포장이사/);
    await snap('recommend');
    await t('close');
    await tap('main [data-tool=compare]');
    await tap('#quoteTools [data-tool=guide]');
    await tap('.guide-answer');
    await p.locator('.guide-answer').nth(1).tap();
    await t('applyService');
    await tap('[data-act=addStorage]');
    await tap('#dateValue');
    await t('jumpPeriod');
    assert.equal(await l('.calendar').count(), 0);
    assert(await l('#periodForm input').evaluate((el) => el.getBoundingClientRect().bottom < innerHeight));
    await snap('period');
    await tap('[data-tool=monthOnly]:last-child');
    assert.match(await l('#periodForm input').inputValue(), /^\d{4}년 \d{1,2}월 중$/);
    assert.equal(await l('[data-tool=monthOnly]:last-child').getAttribute('aria-pressed'), 'true');
    await l('#periodForm input').fill('3월 중순');
    assert.equal(await l('[data-tool=monthOnly]:last-child').getAttribute('aria-pressed'), 'false');
    await t('showCalendar');
    await t('month');
    await tap('[data-tool=day]:not(:disabled)');
    await t('jumpPeriod');
    assert.equal(await l('#periodForm input').inputValue(), '3월 중순');
    await t('showCalendar');
    assert.equal(await l('[data-tool=applyDay]').count(), 1);
    await t('jumpPeriod');
    await l('button[form=periodForm]').tap();
    await l('#quoteTools').waitFor({state:'hidden'});
    assert.match(await p.locator('.plan-recap').textContent(), /반포장이사/);
    await l('[data-field=storagePeriod]').fill('2주');
    assert.match(await l('.storage-result').innerText(), /14박 예상 · 28~42만 원/);
    await l('.storage-result').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await snap('storage');
    const start = l('#dateValue'), end = l('[data-field=pickupDate]');
    const selectDay = async (day) => {
      await start.tap();
      await monthOnCalendar(p, day.slice(0, 7));
      await tap('[data-tool=day][data-value="' + day + '"]');
      await t('applyDay');
      await l('#quoteTools').waitFor({ state: 'hidden' });
    };
    await selectDay('2035-03-06');
    const pickupTop = async () => (await end.boundingBox()).y;
    const initialTop = await pickupTop();
    await end.tap();await monthOnCalendar(p,'2035-03');
    assert(await l('[data-tool=day][data-value="2035-03-04"]').isDisabled());
    await t('close');
    await chooseDate(p,end,'2035-03-07');
    assert.equal(await start.getAttribute('aria-invalid'), null);
    assert.match(await l('.storage-result').innerText(), /1박 · 2~3만 원/);
    assert(Math.abs(await pickupTop() - initialTop) <= 2, 'correcting the date moved the field');
    const fee = await l('.storage-result').boundingBox();
    assert(fee.y >= (await end.boundingBox()).y && fee.y + fee.height <= (await l('.quote-dock').boundingBox()).y);
    assert.match(await l('.dock-open').innerText(), /만 원/);
    await selectDay('2035-03-01');
    await chooseDate(p,end,'2035-03-04');
    assert.equal(await end.getAttribute('aria-invalid'), null);
    assert(await end.evaluate((el) => document.activeElement === el));
    assert.match(await l('.storage-result').innerText(), /3박 · 6~9만 원/);
    assert(await l('.rough-period').isHidden());
    await tap('[data-act=pickupLater]');
    assert.match(await l('.storage-result').innerText(), /14박 예상/);
    await start.tap();
    await t('jumpPeriod');
    assert.equal(await l('#periodForm input').inputValue(), '3월 중순');
    await l('#periodForm input').fill('취소할 변경');
    await t('close');
    await start.tap();
    await t('jumpPeriod');
    assert.equal(await l('#periodForm input').inputValue(), '3월 중순');
    assert.equal(await p.locator('[data-tool=unknownDay]').count(), 0);
    await t('close');
    await tap('[data-act=deferDate]');
    await start.tap();
    await t('jumpPeriod');
    assert.equal(await l('#periodForm input').inputValue(), '');
    await t('close');
    await tap('[data-act=next]');
    await l('.address-search-trigger').waitFor();
    await tap('[data-act=call]');
    await tap('[data-act=callReview]');
    await tap('.review-answers [data-tool=inventory]');
    await addFromList(p,'냉장고');
    await snap('items');
    await t('confirmItems');
    await p.locator('#quoteTools').waitFor({state:'hidden'});
    assert.equal(await p.locator('.review-answers [data-tool=inventory] [role=listitem]').filter({hasText:'냉장고'}).getByText('1개', {exact:true}).count(), 1);
    await snap('callback');
    await tap('[data-act=returnToCall]');
    await tap('dialog.callback [data-act=back]');
    await tap('[data-act=call]');
    await tap('[data-act=callReview]');
    assert.equal(await p.locator('.review-answers [data-tool=inventory] [role=listitem]').filter({hasText:'냉장고'}).getByText('1개', {exact:true}).count(), 1);
    await tap('.review-answers [data-tool=inventory]');
    await t('plus');
    await t('confirmItems');
    await tap('[data-act=returnToCall]');
    await tap('dialog.callback [data-act=back]');
    await tap('[data-act=call]');
    await tap('[data-act=callReview]');
    assert.equal(await p.locator('.review-answers [data-tool=inventory] [role=listitem]').filter({hasText:'냉장고'}).getByText('2개', {exact:true}).count(), 1);
    await tap('.review-answers [data-tool=inventory]');
    await t('minus');
    await p.goBack();
    assert.equal(await p.locator('.review-answers [data-tool=inventory] [role=listitem]').filter({hasText:'냉장고'}).getByText('2개', {exact:true}).count(), 1);
    await tap('[data-act=returnToCall]');
    await l('dialog.callback [data-person=name]').fill('예시 고객');
    await l('dialog.callback [data-person=phone]').fill('01000000000');
    await tap('dialog.callback [data-required]');
    await tap('[data-act=request]');
    await p.getByText('전화 상담 요청을 저장했어요').waitFor();
    assert(await l('.receipt-cost .price-card').isHidden());
    assert(await l('.receipt-info dl').isHidden());
    await snap('receipt-guide');
    await l('.receipt-cost>summary').tap();
    assert(await l('.receipt-cost .charge').isVisible());
    await l('.receipt-info>summary').tap();
    assert.match(await l('.receipt-info').innerText(), /냉장고/);
    await l('.receipt-info>summary').tap();
    await l('.receipt-cost>summary').tap();
    if (process.env.STAFF_KEY) {
      const key = require('fs').readFileSync(process.env.STAFF_KEY, 'utf8').trim();
      const receipt = await l('.receipt-id span').innerText();
      await p.goto(origin + '/?staff#' + key);
      await p.locator('[data-tool=staffDetail]').filter({ hasText: receipt }).tap();
      await l('.case-paper').waitFor();
      const body = await l('main').innerText();
      assert.match(body, /냉장고[\s\S]*2개/);
      assert.match(body, /14박 예상/);
    }
    assert.deepEqual(errors, []);
    console.log('guide, storage, isolated and shared edits, cancellation, callback PASS');
  } finally {
    await b.close();
  }
})();
