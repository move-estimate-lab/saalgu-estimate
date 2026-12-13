const {continueCarryDetails} = require('./carry-steps.cjs');
const assert = require('node:assert/strict');
const { openManualFloor } = require('./manual-floor.cjs');

async function verify(browser, van) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const tap = selector => page.locator(selector + ':visible').first().tap();
  const act = name => tap('[data-act="' + name + '"]');
  const answers = page.locator('.review-answers');
  const row = name => answers.locator('[data-act="' + name + '"]');
  async function address(index) {
    await act('manualAddress');
    await page.locator('#manual').fill(index ? '서울 연희동' : '서울 망원동');
    await act('useManual');
    await page.locator('[data-unit-address]').fill(index ? '302호' : '202호');
    if (van) await act('continueVanAddress');
  }
  async function carry(index) {
    await openManualFloor(page);
    await page.locator('#floorValue').fill(index ? '3' : '2');
    await act('showCarry');
    if (index === 1) {
      await act('unsureTransport');
      await page.locator(van ? '.cargo-picker' : '.review-answers').waitFor();
      assert.equal(await page.locator('[data-field=helpers1]').count(),0);
      await page.goBack();
      assert.equal(await page.locator('[data-act=unsureTransport]').getAttribute('aria-pressed'),'true');
    }
    await act('liftRide');
    await continueCarryDetails(page);
  }
  async function restored(trigger) {
    await page.locator('.review-answers').waitFor();
    await page.waitForFunction(selector => document.activeElement?.matches(selector), trigger);
  }
  try {
    await page.goto(process.env.ORIGIN);
    if (van) {
      await tap('.truck');
      await address(0);
      await address(1);
      await tap('[data-act=vanOption][data-value=together]');
    } else {
      await tap('[data-value="10평 이하"]');
      await tap('[data-value="일반이사"]');
      await act('addStorage');
      await page.locator('#storagePeriod').fill('2주');
      await act('continueStorage');
      await address(0);
    }
    await carry(0);
    if (!van) await address(1);
    await carry(1);
    if (van) {
      await act('cargoDone');
      await act('deferDate');
    }
    await answers.waitFor();
    assert.equal(await answers.getByRole('heading', { name: '신청 내용' }).count(), 1);
    assert.equal(await answers.locator(':scope > summary').count(), 0);
    await page.locator('.review-route').waitFor();
    if (!van) assert.equal(((await row('editService').innerText()).match(/일반이사/g) || []).length, 1);

    for (const index of [0, 1]) {
      const name = 'transport' + index;
      for (const exit of ['browser', 'header', 'cancel', 'save']) {
        await row(name).tap();
        assert.equal(await page.locator('[data-answer=togglePlace]:visible').count(), 0);
        if (exit === 'save') await tap('[data-act=stairsOnly]');
        if (exit === 'browser') await page.goBack();
        if (exit === 'header') await tap('header [data-act=back]');
        if (exit === 'cancel') await act('cancelEdit');
        await restored('.review-answers [data-act=' + name + ']');
        assert.match(await row(name).innerText(), exit === 'save' ? /계단/ : /엘리베이터/);
      }
    }
    for (const index of [0, 1]) {
      const action = 'editFloor' + index;
      const original = String(index + 2);
      await row(action).tap();
      assert.equal(await page.locator('#floorValue').inputValue(), original);
      await page.locator('#floorValue').fill('8');
      await page.goBack();
      await restored('.review-answers [data-act=' + action + ']');
      assert.match(await row(action).innerText(), new RegExp(original + '층'));
      await row(action).tap();
      await page.locator('#floorValue').press('Enter');
      await restored('.review-answers [data-act=' + action + ']');
      const amount = page.locator('#reviewPrice');
      const before = await amount.innerText();
      await row(action).tap();
      const updatedFloor = index ? '8' : '3';
      await page.locator('#floorValue').fill(updatedFloor);
      assert.equal(await page.locator('.dock-step [data-act=showCarry]').innerText(), '수정 저장하기');
      await page.locator('#floorValue').press('Enter');
      await restored('.review-answers [data-act=' + action + ']');
      assert.match(await row(action).innerText(), new RegExp(updatedFloor+'층'));
      assert.match(await row('transport'+index).innerText(), /계단/);
      await page.waitForFunction(previous => {
        const price = document.querySelector('#reviewPrice')?.innerText;
        return price && price !== previous && price.includes('만 원');
      }, before);
      console.log(van ? '용달' : '일반이사', original+'층 → '+updatedFloor+'층', before+' → '+await amount.innerText());
    }
    await row('editFloor0').tap();
    await page.locator('#floorValue').fill('1');
    await act('showCarry');
    await restored('.review-answers [data-act=editFloor0]');
    await row('transport0').tap();
    await tap('[data-act=groundCarry]');
    await continueCarryDetails(page);
    await restored('.review-answers [data-act=transport0]');
    await row('editFloor0').tap();
    const level = page.locator('#floorValue');
    await level.fill('');
    await level.fill('1');
    await act('showCarry');
    await restored('.review-answers [data-act=editFloor0]');
    assert.match(await row('transport0').innerText(), /계단 없이 운반/);
    await row('editFloor0').tap();
    await level.fill('3');
    assert.equal(await page.locator('.dock-step [data-act=showCarry]').innerText(), '운반 방법 선택하기');
    await act('showCarry');
    await act('stairsOnly');
    await continueCarryDetails(page);
    await restored('.review-answers [data-act=editFloor0]');
    assert.match(await row('transport0').innerText(), /계단 이용/);
    await row('transport1').tap();
    await act('unsureTransport');
    await restored('.review-answers [data-act=transport1]');
    const destinationStop = row('transport1').locator('..');
    assert.doesNotMatch(await destinationStop.innerText(), /함께 들 사람|운반 도움/);
    await row('transport0').tap();
    await act('unsureTransport');
    await restored('.review-answers [data-act=transport0]');
    assert.match(await row('carryDetails0').innerText(), /출발지 운반 메모 남기기/);
    const destinationMemo = destinationStop.getByRole('button',{name:'도착지 운반 메모 남기기',exact:true});
    assert.match(await destinationMemo.innerText(), /도착지 운반 메모 남기기/);
    await destinationMemo.tap();
    assert.equal(await page.locator('[data-field=helpers1]').count(),0);
    assert(await page.getByRole('heading',{name:'도착지 운반 메모',exact:true}).isVisible());
    await page.locator('[data-field=n1]').fill('도착하면 후문에서 만나요');
    await act('next');
    await restored('.review-answers [data-act=carryDetails1]');
    assert.match(await destinationStop.innerText(), /도착하면 후문에서 만나요/);
    assert.doesNotMatch(await row('transport0').locator('..').innerText(), /도착하면 후문에서 만나요/);
    const editMemo = destinationStop.getByRole('button',{name:'도착지 운반 메모 수정',exact:true});
    assert.match(await editMemo.innerText(), /도착지 운반 메모 수정/);
    await editMemo.tap();
    await act('cancelEdit');
    await restored('.review-answers [data-act=carryDetails1]');
    for (const stop of [0,1]) {
      await row('carryDetails' + stop).tap();
      const note = page.locator('[data-field=n' + stop + ']');
      await note.fill('후문 경비실 앞 ' + stop);
      await act('next');
      await row('transport' + stop).tap();
      await act('stairsOnly');
      await restored('.review-answers [data-act=transport' + stop + ']');
      await row('carryDetails' + stop).tap();
      assert.equal(await note.inputValue(), '후문 경비실 앞 ' + stop);
      assert.equal(await page.getByText('바뀐 운반 조건에도 이 메모를 전달할까요?').count(), 0);
      await note.fill('');
      await note.press('Enter');
      await restored('.review-answers [data-act=carryDetails' + stop + ']');
      assert.doesNotMatch(await row('transport' + stop).locator('..').innerText(), /후문 경비실/);
    }
    for (const index of [0, 1]) {
      const editAddress = 'edit' + (index + 2);
      const before = await page.locator('#reviewPrice').innerText();
      await row(editAddress).tap();
      if (index === 0) {
        await act('keepAddress');
      } else {
        await act('manualAddress');
        await page.locator('#manual').fill('서울 연희동');
        await act('useManual');
      }
      await act('showCarry');
      await page.locator('#floorValue').fill('10');
      assert.equal(await page.locator('.dock-step [data-act=showCarry]').innerText(), '수정 저장하기');
      await page.locator('#floorValue').press('Enter');
      await restored('.review-answers [data-act=' + editAddress + ']');
      assert.match(await row('editFloor' + index).innerText(), /10층/);
      assert.match(await row('transport' + index).innerText(), /계단 이용/);
      await page.waitForFunction(previous => {
        const price = document.querySelector('#reviewPrice')?.innerText;
        return price && price !== previous;
      }, before);
    }
    const initial = await row('revisedate').innerText();
    await row('revisedate').tap();
    await tap('#dateValue');
    await page.locator('#quoteTools[open] [data-tool=day]:enabled').last().tap();
    await page.goBack();
    await page.locator('#quoteTools').waitFor({ state: 'hidden' });
    await page.locator('#dateValue').waitFor();
    await act('cancelEdit');
    await restored('.review-answers [data-act=revisedate]');
    assert.equal(await row('revisedate').innerText(), initial);

    const inventory = answers.locator('[data-tool=inventory]');
    await inventory.tap();
    if (van) await page.locator('[data-cargo-draft]').fill('책상은 분해해 둘게요');
    await tap('#quoteTools [data-tool=confirmItems]');
    await restored('.review-answers [data-tool=inventory]');
    if (van) assert.match(await inventory.innerText(), /책상은 분해해 둘게요/);
    assert.deepEqual(errors, []);
    console.log(van ? '용달 통과' : '보관 포함 일반이사 통과');
  } finally {
    await page.close();
  }
}
(async () => {
  const { PW, WK, CHROME } = process.env;
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    await verify(browser, false);
    await verify(browser, true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
