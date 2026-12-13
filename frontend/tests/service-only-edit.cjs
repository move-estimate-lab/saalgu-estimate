const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;

async function check(browser, width, timing) {
  const page = await browser.newPage({
    viewport: { width, height: 740 }, isMobile: true, hasTouch: true,
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const el = q => page.locator(q + ':visible').first();
  const tap = q => el(q).tap();
  const act = name => tap('[data-act=' + name + ']');
  const history = () => tap('.answer-turn summary');
  await page.goto(ORIGIN);
  await tap('[data-value="11~20평"]');
  await tap('[data-value=포장이사]');
  if (timing === 'exact') {
    await tap('#dateValue');
    await tap('.calendar button:not(:disabled)');
    await tap('[data-tool=applyDay]');
  } else if (timing === 'period') {
    await tap('#dateValue');
    await tap('[data-tool=jumpPeriod]');
    await tap('[data-tool=monthOnly]');
    await tap('button[form=periodForm]');
  } else await act('deferDate');
  await act('manualAddress');
  await el('#manual').fill('서울 역삼동'); await act('useManual');
  await openManualFloor(page);
  await el('#floorValue').waitFor();
  await history();
  const date = await el('[data-act=edit1] span').innerText();
  assert(date);
  await act('editService');
  await tap('[data-key=type][data-value=반포장이사]');
  assert.equal(await page.locator('#dateQuestion').count(), 0);
  assert.equal(await el('[data-value=반포장이사]').getAttribute('aria-pressed'), 'true');
  await act('next');
  await openManualFloor(page);
  await el('#floorValue').waitFor();
  await history();
  assert.match(await el('[data-act=editService]').innerText(), /반포장이사/);
  assert.equal(await el('[data-act=edit1] span').innerText(), date);
  assert.match(await el('.last-answer').innerText(), /역삼동/);
  await act('editService');
  await tap('[data-value=포장이사]');
  await el('#staffChoices[data-layout=edit]').waitFor();
  await tap('[data-key=staff][data-value="필요 없어요"]');
  await page.getByText('수정 취소', {exact:true}).tap();
  await openManualFloor(page);
  await el('#floorValue').waitFor();
  await history();
  assert.match(await el('[data-act=editService]').innerText(), /반포장이사/);
  assert.equal(await el('[data-act=edit1] span').innerText(), date);
  await act('edit1');
  await act('addStorage');
  assert.equal(await page.locator('main .packing-field').count(),0);
  await el('#dateQuestion').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, timing, 'PASS');
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    await Promise.all([[320,'exact'],[360,'period'],[430,'unknown']].map(args => check(browser,...args)));
  } finally { await browser.close(); }
})();
