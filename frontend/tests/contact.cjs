// Run against an isolated demo server with synthetic data only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const origin = process.env.ORIGIN;
  assert(origin && process.env.STAFF_KEY);
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const l = q => p.locator(q).first();
    const tap = q => l(q).tap();
    await p.goto(origin);
    await tap('[data-act=call]');
    await l('dialog [data-person=name]').fill('가상 고객');
    await tap('dialog .requests>summary');
    await l('dialog [data-field=requestNote]').fill('상담 메모 확인');
    await tap('dialog .requests>summary');
    const phone = l('dialog [data-person=phone]');
    await tap('dialog [data-required]');
    for (const invalid of ['0101234567', '01112345678', '010123456789']) {
      await phone.fill(invalid);
      await tap('[data-act=request]');
      assert.equal(await phone.getAttribute('aria-invalid'), 'true');
    }
    await tap('.call-options>summary');
    await tap('dialog .verify>summary');
    await tap('dialog [data-method=kakao]');
    await tap('dialog [data-act=verify]');
    assert.equal(await phone.getAttribute('aria-invalid'), 'true');
    await phone.fill('01000000000');
    await phone.blur();
    assert.equal(await phone.inputValue(), '010-0000-0000');
    await phone.tap();
    assert(await phone.evaluate(el => el === document.activeElement));
    await tap('dialog [data-act=verify]');
    await tap('[data-act=request]');
    await tap('.receipt-contact summary');
    await l('[data-correction]').fill('010123');
    await tap('[data-act=correctPhone]');
    assert.equal(await l('[data-correction]').getAttribute('aria-invalid'), 'true');
    const correction = l('[data-correction]');
    await correction.fill('0101234');
    assert.equal(await correction.getAttribute('aria-invalid'), 'true');
    await correction.fill('010 0000 0001');
    assert.equal(await correction.getAttribute('aria-invalid'), null);
    let finishSave;
    const pendingSave = new Promise(resolve => { finishSave = resolve; });
    await p.route('**/api/correct-phone', async route => {
      await pendingSave;
      await route.fulfill({status: 503});
    }, {times: 1});
    const save = l('[data-act=correctPhone]');
    await save.tap();
    assert.equal(await save.getAttribute('aria-disabled'), 'true');
    assert.match(await save.innerText(), /저장 중/);
    assert(await save.evaluate(el => el === document.activeElement));
    finishSave();
    await l('.correction-hint.save-error').waitFor();
    assert(await l('[data-act=correctPhone]').evaluate(el => el === document.activeElement));
    await correction.fill('010-0000-0001');
    assert.equal(await p.locator('.correction-hint.save-error').count(), 0);
    await correction.press('Enter');
    await p.getByText('연락처 010-0000-0001', {exact:true}).waitFor();
    const id = await l('.receipt-id span').innerText();
    await tap('.receipt-info > summary');
    assert.match(await l('.receipt-info').innerText(), /인증 없이 신청/);
    const key = fs.readFileSync(process.env.STAFF_KEY, 'utf8').trim();
    await p.goto(origin + '/?staff#' + key);
    await p.locator('.staff-row').filter({ hasText: id }).tap();
    assert.match(await l('.case-customer-notes').innerText(), /상담 메모 확인/);
    assert.equal(await l('.case-person a[href^="tel:"]').innerText(), '010-0000-0001');
    const response = await p.request.post(origin + '/api/staff', {headers:{Origin:origin},data:{id:new URL(p.url()).searchParams.get('case'),key}});
    assert(response.ok());
    const stored = await response.json();
    assert.equal(stored.verification, 'none');
    assert.equal(stored.demoVerified, false);
    assert.deepEqual(errors, []);
    console.log('contact PASS');
  } finally { await browser.close(); }
})();
