const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
// Run with synthetic data against an isolated demo server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const { ORIGIN, STAFF_KEY, WK, CHROME, SHOTS } = process.env;
  assert(ORIGIN && STAFF_KEY);
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const find = (selector) => page.locator(selector).first();
  const tap = (selector) => find(selector).tap();
  const act = (action) => tap('[data-act=' + action + ']:visible');
  try {
    await page.goto(ORIGIN);
    await tap('.truck');
    await act('manualAddress');
    await find('#manual').fill('서울 강남구');
    await act('useManual');
      await act('continueVanAddress');
    await act('pending');
    assert(await find('#dateQuestion').isHidden());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(SHOTS)await page.screenshot({path:SHOTS+'/carry-question.png'});
    await tap('[data-value=together]');
    await openManualFloor(page);
    await find('[data-field=f0]').fill('2');
    await act('showCarry');
    assert.equal(await page.locator('#finish, [data-field=helpers0]').count(), 0);
    await act('stairsOnly');
    await page.locator('.cargo-picker').waitFor();
    assert.equal(await page.locator('#finish').count(),0);
    await page.goBack();
    assert.equal(await find('[data-act=stairsOnly]').getAttribute('aria-pressed'),'true');
    await act('stairsOnly');
    await addCargo(page,'침대');await act('cargoDone');await act('deferDate');
    await act('carryDetails0');
    const heading = page.getByRole('heading',{name:'출발지 운반 인원·메모'});
    await page.reload();await heading.waitFor();
    const memo = find('[data-field=n0]');
    assert(await memo.isVisible());
    assert.equal(await find('[data-field=helpers0]').inputValue(), '가능(인원 미정)');
    await page.getByRole('button', {name: /^출발지에서 함께 짐을 들 분,/}).tap();
    await page.locator('#choiceSheet').getByRole('button', {name:'2명 이상',exact:true}).tap();
    await memo.fill('후문에서 만나요');
    await memo.press('Enter');
    assert.match(await find('.review-answers').innerText(), /후문에서 만나요/);
    assert.match(await find('.review-answers').innerText(), /2명 이상/);
    await act('contactSection');
    await find('[data-person=name]').fill('테스트 고객');
    await find('[data-person=phone]').fill('01000000000');
    await find('[data-required]').check();
    await act('next');
    const id = await find('.receipt-id span').innerText();
    await tap('.receipt-info>summary');
    assert((await find('.receipt-info').innerText()).includes('도움 2명 이상'));
    await page.goto(ORIGIN + '/?staff#' + fs.readFileSync(STAFF_KEY, 'utf8').trim());
    await page.locator('.staff-row').filter({ hasText: id }).tap();
    const staff = await find('.staff-brief').innerText();
    assert.match(staff, /출발지[\s\S]*도움 2명 이상/);
    assert.match(staff, /도착지/);

    assert.deepEqual(errors, []);
    console.log('PASS carry help, pending destination, receipt and staff');
  } catch (error) {
    console.error(await find('main').innerText({timeout: 500}).catch(() => ''), errors);
    throw error;
  } finally {
    await browser.close();
  }
})();
