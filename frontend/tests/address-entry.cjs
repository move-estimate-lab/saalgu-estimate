const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Offline provider simulation exercises the same result selection and fallback
// at both ends of a trip. Only run against an isolated demo DB.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const { ORIGIN, STAFF_KEY, WK, CHROME, SHOTS } = process.env;
  assert(ORIGIN && STAFF_KEY);
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const el = q => page.locator(q + ':visible').first();
    const tap = q => el(q).tap();
    const act = key => tap('[data-act=' + key + ']');
    const snap = async name => {
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' });
    };
    let offline = true;
    await page.route('https://**/*', async route => {
      if (offline || !route.request().url().includes('postcode.v2.js')) return route.abort();
      return route.fulfill({contentType:'application/javascript',body:`
        window.kakao = {Postcode: class {
          constructor(options) { this.choose = options.oncomplete; this.search = options.onsearch; }
          embed(box, {q}) {
            const input = document.createElement('input');
            input.type='search'; input.value=q;
            input.addEventListener('input',()=>this.search({q:input.value,count:1}));
            const result=document.createElement('button');
            result.textContent='가상문화센터';
            result.onclick=()=>this.choose({address:'부산 해운대구 가상로 22',buildingName:'가상문화센터',buildingCode:'fixture-only'});
            box.replaceChildren(input,result);
          }
        }};
      `});
    });
    await page.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    await tap('[data-value="포장이사"]');
    await act('deferDate');
    await act('openAddressSearch');
    await el('.lookup-guide').filter({hasText:'연결하지 못했어요'}).waitFor();
    assert.equal(await el('[data-act=manualAddress]').count(),0);
    assert.equal(await page.locator('.address-query input').count(),0);
    await snap('unavailable');
    await act('closeLookup');
    await act('manualAddress');
    await el('#manual').fill('서울 마포구 가상빌딩');
    await act('useManual');
    await el('[data-field=detail0]').fill('후문');
    assert.match(await el('[data-unit-address]').inputValue(), /후문/);
    await openManualFloor(page);
    await el('#floorValue').fill('3');
    await act('showCarry');
    await act('stairsOnly');
    await continueCarryDetails(page);
    offline = false;
    await act('openAddressSearch');
    const provider=page.frameLocator('#inlineSearch');
    await provider.getByRole('searchbox').fill('가상문화센터');
    await page.waitForFunction(()=>JSON.parse(sessionStorage.getItem('progressDraft')).pages[history.state.id]?.lookup==='가상문화센터');
    assert.equal(await el('[data-act=manualAddress]').count(),0);
    await page.goBack();
    await act('openAddressSearch');
    await provider.getByRole('searchbox').waitFor();
    assert.equal(await provider.getByRole('searchbox').inputValue(),'가상문화센터');
    await provider.getByRole('button',{name:'가상문화센터'}).tap();
    await openManualFloor(page);
    await el('#floorValue').fill('1');
    await act('showCarry');
    await act('groundCarry');
    await continueCarryDetails(page);
    const review = await el('.review-route').innerText();
    assert.match(review,/가상빌딩/);
    assert.match(review,/가상로 22.*가상문화센터/s);
    assert.doesNotMatch(review,/상세 미정/);
    await snap('review');
    await act('contactSection');
    await el('[data-person=name]').fill('테스트 고객');
    await el('[data-person=phone]').fill('01000000000');
    await el('[data-required]').check();
    await act('next');
    const id = await el('.receipt-id span').innerText();
    await page.goto(ORIGIN + '/?staff#' + fs.readFileSync(STAFF_KEY,'utf8').trim());
    await page.locator('.staff-row').filter({hasText:id}).tap();
    const brief = await el('.case-workspace .review-sheet').innerText();
    for (const value of ['후문','가상빌딩','가상로 22','가상문화센터']) assert(brief.includes(value),value);
    const staffId=new URL(page.url()).searchParams.get('case');
    const key=fs.readFileSync(STAFF_KEY,'utf8').trim();
    const response=await page.request.post(ORIGIN+'/api/staff',{headers:{Origin:ORIGIN},data:{key,id:staffId}});
    const record=await response.json();
    assert(!record.verified0 && record.verified1);
    await page.request.post(ORIGIN+'/api/remove',{headers:{Origin:ORIGIN},data:{key,id:staffId}});
    assert.deepEqual(errors, []);
    console.log('PASS building search, fallback, review and staff handoff');
  } finally { await browser.close(); }
})();
