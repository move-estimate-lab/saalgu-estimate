const assert = require('node:assert/strict');
const { addCargo } = require('./add-cargo.cjs');
const { openManualFloor } = require('./manual-floor.cjs');
const { continueCarryDetails } = require('./carry-steps.cjs');
const { ORIGIN, CHROME, PW, WK } = process.env;

async function packingJourney(browser, scenario) {
  const page = await browser.newPage({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(6000);
  const tap = selector => page.locator(selector + ':visible').first().tap();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  try {
    await page.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    if (scenario.earlyItem) {
      await tap('[data-tool=more]');
      await tap('[data-tool=inventory]');
      await addCargo(page, scenario.earlyItem);
      await tap('[data-tool=confirmItems]');
      await page.locator('#quoteTools').waitFor({state:'hidden'});
    }
    await tap('[data-value=포장이사]');
    await tap('[data-act=deferDate]');
    for (const address of ['서울 망원동', '서울 연희동']) {
      await tap('[data-act=manualAddress]');
      await page.locator('#manual').fill(address);
      await tap('[data-act=useManual]');
      await openManualFloor(page);
      await page.locator('#floorValue').fill('3');
      await tap('[data-act=showCarry]');
      await tap('[data-act=stairsOnly]');
      await continueCarryDetails(page);
    }
    const screen = page.locator('main:has(.cargo-picker)');
    await screen.waitFor();
    const loose = screen.getByRole('group', {name:/옷·책/});
    const quoteButton = page.getByRole('button', {name:'견적 보기', exact:true});
    const bounds = await loose.boundingBox();
    const footer = await quoteButton.boundingBox();
    assert(bounds.y > 0 && bounds.y + bounds.height <= footer.y, '첫 화면에 잔짐 선택까지 보여야 함');
    assert((await screen.locator('em').first().innerText()).includes('6 / 7'));
    if (scenario.earlyItem) {
      assert.equal(await screen.locator('[data-item-icon="' + scenario.earlyItem + '"]').getAttribute('data-count'), '1');
      assert((await screen.locator('.inventory-items').innerText()).includes(scenario.earlyItem));
    }
    for (const name of scenario.items.filter(item => item !== scenario.earlyItem)) {
      if (name !== '에어컨' || !scenario.acType) { await addCargo(page, name); continue; }
      await tap('[data-item-icon=에어컨]');
      const picker = page.locator('#choiceSheet');
      await picker.getByRole('button',{name:scenario.acType, exact:true}).tap();
      await picker.getByRole('button',{name:'담기', exact:true}).tap();
      await picker.waitFor({state:'hidden'});
    }
    if (scenario.loose) {
      await screen.getByRole('radio', {name:scenario.items.length ? '큰 짐은 이게 전부예요' : '큰 짐은 없어요'}).check();
      await loose.getByRole('radio', {name:scenario.loose, exact:true}).check();
      if (scenario.boxes) await loose.getByRole('textbox').fill(String(scenario.boxes));
    }
    if (scenario.items.length) {
      await page.reload();
      await screen.waitFor();
      for (const name of scenario.items) {
        assert.equal(await screen.locator('[data-item-icon="'+name+'"]').getAttribute('data-count'), '1');
      }
      assert(await loose.getByRole('radio', {name:scenario.loose, exact:true}).isChecked());
    }
    await quoteButton.tap();
    const row = page.locator('.review-answers [data-tool=inventory]');
    await row.waitFor();
    const summary = await row.innerText();
    for (const name of scenario.items) assert(summary.includes(name), summary);
    if (scenario.acType) assert(summary.includes(scenario.acType), summary);
    if (scenario.loose) assert(summary.includes(scenario.boxes ? scenario.boxes+'박스' : scenario.loose), summary);
    else assert(!summary.includes('없어요') && !summary.includes('목록이 전부예요'), summary);
    if (scenario.items.length) {
      await row.tap();
      await page.getByRole('button', {name:'목록 반영하기'}).tap();
      await page.locator('#quoteTools').waitFor({state:'hidden'});
    }
    assert.deepEqual(pageErrors, []);
    console.log(scenario.name, summary.replaceAll('\n',' '));
  } catch (error) {
    console.error(scenario.name, (await page.locator('main').innerText()).slice(0,600), pageErrors);
    throw error;
  } finally { await page.close(); }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const scenario of [
      { name:'책상 한 개', earlyItem:'책상', items:['책상'], loose:'없어요' },
      { name:'에어컨 종류 미정', items:['에어컨'], loose:'없어요' },
      { name:'집 전체', acType:'벽걸이에어컨', items:['냉장고','세탁기','침대','책상','에어컨'], loose:'있어요', boxes:8 },
      { name:'잔짐만 있음', items:[], loose:'있어요', boxes:3 },
      { name:'짐 미파악', items:[] },
    ]) await packingJourney(browser, scenario);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
