const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, WK, CHROME, SHOTS } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
      locale: 'ko-KR',
    });
    p.setDefaultTimeout(5500);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const el = (q) => p.locator(q + ':visible').first(),
      tap = (q) => el(q).tap(),
      act = (k) => tap('[data-act=' + k + ']'),
      v = (k) => tap('[data-value="' + k + '"]');
    const shot = async (name) => {
      await p.waitForTimeout(300);
      if (SHOTS) await p.screenshot({ path: SHOTS + '/' + name + '.png' });
    };
    await p.goto(ORIGIN);
    await v('11~20평');
    await v('포장이사');
    await tap('.last-answer');
    await v('반포장이사');
    await act('next');
    await el('#dateQuestion').waitFor();
    assert.match(await el('.last-answer').innerText(), /반포장이사/);
    await act('deferDate');
    await tap('.last-answer');
    await el('#quoteTools').waitFor();
    await tap('#quoteTools [data-tool=close]');
    await p.locator('#quoteTools').waitFor({state:'hidden'});
    await act('manualAddress');
    await el('#manual').fill('마포구청');
    await tap('[data-act=useManual]');
    await openManualFloor(p);
    await el('#floorValue').fill('3');
    await act('showCarry');
    await act('stairsOnly');
    await continueCarryDetails(p);
    assert.match(await el('.last-answer').innerText(), /3층.*계단/);
    assert.match(await el('.dock-basis').innerText(), /계단 운반.*4~6/);
    await shot('stairs');
    await tap('.last-answer');
    await tap('[data-act=ladder]');
    await continueCarryDetails(p);
    await el('.last-answer').filter({ hasText: '사다리차' }).waitFor();
    await shot('changed');
    await act('manualAddress');
    await el('#manual').fill('선택하지않은검색어');await tap('dialog .sheet-close');
    await act('pending');
    await el('.review-sheet').waitFor();
    assert.doesNotMatch(await el('.review-sheet').innerText(), /선택하지않은검색어/);
    await shot('unknown');
    await p.goBack();
    await el('.address-search-trigger').waitFor();
    await act('manualAddress');
    await el('#manual').fill('강남구청');
    await tap('[data-act=useManual]');
    await openManualFloor(p);
    await el('#floorValue').fill('1');
    await act('showCarry');
    await act('groundCarry');
    await continueCarryDetails(p);
    assert.match(await el('.review-sheet').innerText(), /강남구청/);
    await p.goto(ORIGIN + '/?fresh=1');
    const other = await browser.newPage({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
    });
    other.setDefaultTimeout(5000);
    await other.goto(ORIGIN);
    const click = (q) =>
      other
        .locator(q + ':visible')
        .first()
        .tap();
    await click('.truck');
    await click('[data-act=deferOrigin]');
    await click('[data-act=pending]');
    assert.match(await other.locator('.van-scope').innerText(), /도착지가 미정이라 10km/);
    await click('.last-answer');
    await click('[data-act=manualAddress]');
    await other.locator('#manual').fill('양천구'); await click('[data-act=useManual]');
      await click('[data-act=continueVanAddress]');
    await other.locator('.van-scope').waitFor();
    assert.match(await other.locator('.last-answer').innerText(), /양천구/);
    assert.deepEqual(errors, []);
    console.log('continuity PASS');
  } finally {
    await browser.close();
  }
})();
