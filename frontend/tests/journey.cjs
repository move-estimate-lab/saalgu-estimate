const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addFromList} = require('./add-cargo.cjs');
const { chromium, webkit } = require(process.env.PW || 'playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict');
const origin = process.env.ORIGIN || 'http://127.0.0.1:48762',
  staff = fs
    .readFileSync(process.env.STAFF_KEY || process.env.HOME + '/.saalgu-estimate-demo/staff.key', 'utf8')
    .trim();
(async () => {
  const browser = await (process.env.WK ? webkit : chromium).launch({ executablePath: process.env.WK || process.env.CHROME });
  const errors = [];
  async function tab(width = 360) {
    const page = await browser.newPage({
      viewport: { width, height: 740 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      deviceScaleFactor: 2,
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(4500);
    return page;
  }
  let p = await tab(),
    l = (x) => p.locator(x).first(),
    a = (v) => l('[data-act="' + v + '"]').tap(),
    tool = async (v, value) =>
      l(
        ((await p.locator('#quoteTools[open]').count()) ? '#quoteTools ' : '') +
          '[data-tool="' +
          v +
          '"]' +
          (value ? '[data-value="' + value + '"]' : ''),
      ).tap(),
    f = (k, v) => l('[data-field="' + k + '"]').fill(v),
    snap = async (n) => {
      await p.waitForTimeout(230);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n);
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png', scale: 'css' });
    };
  async function openLibraryFromCost() {
    const saved = p.getByRole('button', {name:'저장함', exact:true});
    if (await saved.isVisible()) return saved.tap();
    // The current version can be compared without saving another copy.
    await tool('close');
    await tool('more');
    await tool('library');
  }
  async function manual(v) {
    await a('manualAddress');
    await l('#manual').fill(v);
    await a('useManual');
  }
  async function make(kind) {
    if (!(await l('.share-links').evaluate(el=>el.open))) await l('.share-links>summary').tap();
    await tool('makeLink', kind);
    await tool('publishLink', kind);
    await l('#shareUrl').waitFor();
    return {
      url: await l('#shareUrl').inputValue(),
      pin: (await l('#quoteTools h3').innerText()).match(/\d{6}/)[0],
    };
  }
  async function read(v, code = v.pin) {
    await p.goto(v.url);
    await l('#unlock input').fill(code);
    await l('#unlock button').tap();
  }
  try {
    await p.goto(origin);
    await snap('start');
    await a('unknown');
    assert.equal(await p.locator('.scope-options .option-price').count(), 0);
    await tool('compare');
    const prices = await p.locator('.service-compare .charge:not([data-staff="필요해요"]) strong').allTextContents();
    assert.equal(prices.length, 4);
    await tool('close');
    await tool('more');
    await tool('library');
    const undecided = await make('family');
    await p.close();
    p = await tab(320);
    await read(undecided);
    await l('.shared-rates').waitFor();
    const shared = p.locator('.shared-rate');
    assert.deepEqual(await shared.filter({ hasNotText: '보관' }).locator('strong').allTextContents(), prices);
    assert.match(await l('main').innerText(), /평수 미정/);
    await snap('family-options');
    await p.close();
    p = await tab();
    await p.goto(origin);
    await l('[data-value="11~20평"]').tap();
    await snap('services');
    await l('[data-value="포장이사"]').tap();
    await l('.plan-recap > summary').tap();
    await l('.plan-recap [data-act=changeStaff]').tap();
    await l('[data-value="필요 없어요"]').tap();
    await tool('calendar');
    await snap('calendar');
    await l('[data-tool=day]:not([disabled])').last().tap();
    await tool('applyDay');
    await selectTestApartment(p);
    await p.locator('[data-unit-address]').fill('101동');
    await p.locator('[data-unit-address]').press('Enter');
    await openManualFloor(p);
    await f('f0', '5');
    await a('showCarry');
    await a('liftRide');
        await continueCarryDetails(p);
    await manual('테스트 도착지');
    await openManualFloor(p);
    await f('f1', '3');
    await a('showCarry');
    await a('stairsOnly');
    await continueCarryDetails(p);
    await a('finishPackingInventory');
    await l('.overview').waitFor();
    await a('contactSection');
    assert(await l('[data-person=name]').evaluate((el) => el === document.activeElement));
    await l('[data-person=name]').blur();
    await tool('quote');
    await tool('distance');
    await l('#kmForm input').fill('27');
    await l('#kmForm button').tap();
    await tool('quote');
    await p.locator('#quoteTools .tool-body').evaluate((el) => (el.scrollTop = 0));
    await snap('breakdown');
    await tool('savePlan');
    await tool('close');
    await a('transport1');
    await p.locator('[data-act=ladder]').tap();
    await continueCarryDetails(p);
    await tool('quote');
    await openLibraryFromCost();
    await tool('side');
    await snap('compare');
    assert((await l('.side').innerText()).includes('계단'));
    assert((await l('.side').innerText()).includes('사다리차'));
    await tool('quote');
    await tool('inventory');
    if (process.env.PHOTO) {
      await l('#photoInput').setInputFiles(process.env.PHOTO);
      await l('.photo-row').waitFor({timeout: 90000});
      assert((await p.locator('.item-row').count()) > 0);
      await tool('plus');
      const corrected = await p.locator('.item-row').allTextContents();
      await l('#photoInput').setInputFiles(process.env.PHOTO);
      await p.getByText(/이미 추가한 사진/).waitFor({ timeout: 90000 });
      assert.deepEqual(await p.locator('.item-row').allTextContents(), corrected);
      assert.equal(await p.locator('.photo-row').count(), 1);
    }
    await l('[data-item-icon=냉장고]').tap();
    const fridge = p.locator('#choiceSheet');
    for (const name of ['양문형냉장고', '4도어', '담기']) {
      await fridge.getByRole('button', {name, exact: true}).tap();
    }
    await fridge.waitFor({state:'hidden'});
    await p.locator('#addItem').getByRole('button').tap();
    const itemSheet = p.locator('#choiceSheet');
    await itemSheet.getByRole('searchbox').fill('붙박이장 3문');
    await itemSheet.getByRole('button',{name:/옷장.*붙박이장.*3문/}).first().tap();
    await itemSheet.getByRole('button',{name:'담기',exact:true}).tap();
    await itemSheet.waitFor({state:'hidden'});
    await p.locator('[data-work-slot] details').filter({has:p.locator('[data-item-work=install]')}).last().locator('summary').click();
    await p.getByRole('group', {name: /^붙박이장.*작업 요청$/}).locator('[data-item-work="install"]').check();
    await addFromList(p,'침대');
    await addFromList(p,'세탁기');
    await p.getByRole('button',{name:/^세탁기 종류와 규격,/}).tap();
    const choice = p.locator('#choiceSheet');
    await choice.getByRole('button',{name:'드럼세탁기',exact:true}).tap();
    await choice.getByRole('button',{name:'잘 모르겠어요',exact:true}).tap();
    await choice.getByRole('button',{name:'적용',exact:true}).tap();
    await choice.waitFor({state:'hidden'});
    await addFromList(p,'기타');
    await l('[data-item-description]').fill('대형 식물');
    await p.locator('[data-tool=plus]').last().tap();
    assert.equal(await l('[data-item-description]').inputValue(), '대형 식물');
    await l('[data-item-description]').fill('대형 식물 2m');
    await snap('inventory');
    await tool('confirmItems');
    const reminder = p.locator('[data-save-reminder]');
    await reminder.getByRole('button', {name:'없어요', exact:true}).tap();
    await p.locator('#quoteTools').waitFor({state:'hidden'});
    assert.match(await l('.review-answers [data-tool=inventory]').innerText(), /대형 식물 2m/);
    await snap('review');
    await l('[data-person=name]').fill('체험고객');
    await l('[data-person=phone]').fill('01000000000');
    await tool('quote');
    await openLibraryFromCost();
    await tool('savePlan');
    assert.match(await l('.saved-item').textContent(), /대형 식물 2m/);
    const family = await make('family');
    await tool('quote');
    await openLibraryFromCost();
    const resume = await make('resume');
    await tool('close');
    const buyer = p;
    p = await tab(320);
    await read(family, family.pin === '000000' ? '111111' : '000000');
    await l('.err').waitFor();
    await l('#unlock input').fill(family.pin);
    await l('#unlock button').tap();
    await l('.price-card').waitFor();
    const text = await l('main').innerText();
    assert(!/대형 식물|테스트 도착지|체험고객|01000000000|살구아파트/.test(text));
    await snap('family');
    p = buyer;
    await tool('quote');
    await openLibraryFromCost();
    await tool('revokeLink', family.url.split('=').pop());
    await tool('close');
    p = await tab();
    await read(family);
    await l('.err').waitFor();
    p = await tab();
    await read(resume);
    await l('[data-tool=import]').waitFor();
    await p.reload();
    await tool('import');
    await l('.overview').waitFor();
    await tool('quote');
    await tool('inventory');
    assert.equal(await l('[data-item-description]').inputValue(), '대형 식물 2m');
    await tool('close');
    await a('contactSection');
    assert(await l('[data-person=name]').evaluate((el) => el === document.activeElement));
    await l('[data-person=name]').blur();
    assert.equal(await l('[data-person=name]').inputValue(), '');
    await p.locator('.review-route').waitFor();
    assert((await l('.review-answers').innerText()).includes('테스트 도착지'));
    p = await tab();
    await read(resume);
    await l('.err').waitFor();
    p = buyer;
    if (process.env.PHOTO) {
      assert(!(await l('[data-photo-consent]').isChecked()));
      if (process.env.ATTACH) await l('[data-photo-consent]').check();
    }
    await l('[data-required]').check();
    await a('next');
    await p.getByText('견적 신청서를 저장했어요').waitFor();
    assert(await l('.receipt-cost .price-card').isHidden());
    assert(await l('.receipt-info dl').isHidden());
    await snap('receipt-journey');
    await l('.receipt-cost>summary').tap();
    assert(await l('.receipt-cost .charge').isVisible());
    await l('.receipt-info>summary').tap();
    assert.match(await l('.receipt-info').innerText(), /양문형냉장고\(4도어\).*대형 식물 2m 2개/);
    await l('.receipt-info>summary').tap();
    await l('.receipt-cost>summary').tap();
    assert.match(await l('.receipt-info').textContent(), /붙박이장\(3문\) 1개 · 설치 요청/);
    assert.match(await l('.receipt-info').textContent(), /침대 1개 · 규격 미정, 드럼세탁기 1개/);
    await snap('done');
    const receipt = (await l('main').innerText()).match(/접수 번호 (\S+)/)[1];
    p = await tab();
    await p.goto(origin + '/?staff');
    await l('#staffLogin input').fill('wrong');
    await l('#staffLogin button').tap();
    await l('.err').waitFor();
    await l('#staffLogin input').fill(staff);
    await l('#staffLogin button').tap();
    const row = p.locator('.staff-row').filter({ hasText: receipt });
    await row.tap();
    const estimatePaper = p.locator('.case-paper');
    await estimatePaper.waitFor();
    for (const [name, details] of [
      ['양문형냉장고', /4도어/], ['대형 식물 2m', /2개/], ['붙박이장', /3문[\s\S]*설치 요청/],
      ['침대', /규격 미정/], ['드럼세탁기', /규격 미정/],
    ]) {
      assert.match(await estimatePaper.getByRole('row').filter({hasText:name}).innerText(), details);
    }
    assert.match(await estimatePaper.innerText(), /27km/);
    assert.doesNotMatch(await l('main').innerText(), /고객 선택.*짐 운반/);
    assert.equal(await p.locator('.staff-photo').count(), process.env.ATTACH ? 1 : 0);
    if (!process.env.ATTACH) await snap('staff');
    await p.getByRole('group',{name:'상담 상태'}).getByRole('button',{name:'상담 중'}).tap();
    await l('.staff-status [aria-pressed=true]').filter({hasText:'상담 중'}).waitFor();
    await p.getByRole('link', {name:'상담 목록',exact:true}).tap();
    await row.waitFor();
    assert((await row.innerText()).includes('상담 중'));
    await row.tap();
    await p.getByRole('button', {name:'접수 삭제', exact:true}).tap();
    await p.locator('.confirm-change [data-approve]').tap();
    await p.locator('[data-tool=logout]').waitFor();
    assert.equal(await row.count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      'PASS pricing, storage, photo, family PIN + revoke, single use transfer, staff permissions, status, delete',
    );
  } finally {
    await browser.close();
  }
})();
