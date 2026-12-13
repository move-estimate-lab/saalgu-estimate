const {continueCarryDetails} = require('./carry-steps.cjs');
// Browser-only customer actions against a disposable local API and synthetic staff inbox.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { addCargo } = require('./add-cargo.cjs');
const { openManualFloor } = require('./manual-floor.cjs');
const { ORIGIN, PW, WK, CHROME, STAFF_KEY, PREVIOUS_DIST_HTML } = process.env;
// Optional upgrade run: the old app writes its real visit and draft before the new app resumes them.
const previousBuild = PREVIOUS_DIST_HTML ? readFileSync(PREVIOUS_DIST_HTML) : null;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname) && STAFF_KEY);

async function runJourney(browser, van) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(6500);
  const errors = [];
  let usePreviousBuild = !!previousBuild;
  context.on('page', (tab) => tab.on('pageerror', (error) => errors.push(error.message)));
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (usePreviousBuild && url === ORIGIN + '/' && route.request().isNavigationRequest()) {
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: previousBuild });
    }
    return url.startsWith(ORIGIN + '/') || url.startsWith('blob:' + ORIGIN + '/')
      ? route.continue()
      : route.abort();
  });
  let page = await context.newPage();
  const visible = (selector) => page.locator(selector + ':visible').first();
  const tap = (selector) => visible(selector).tap();
  const act = (name) => tap('[data-act="' + name + '"]');
  const tool = (name) => tap('[data-tool="' + name + '"]');
  const address = async (index) => {
    await act('manualAddress');
    await visible('#manual').fill(index ? '서울 연희동' : '서울 망원동');
    await act('useManual');
    await visible('[data-field=detail' + index + ']').fill(index ? '1201호' : '301호');
    if (van) await act('continueVanAddress');
  };
  const carry = async (index) => {
    await openManualFloor(page);
    await visible('#floorValue').fill(index ? '12' : '3');
    await act('showCarry');
    if (!index) {
      await act('liftRide');
      if (usePreviousBuild) {
        usePreviousBuild = false;
        await page.reload();
        await visible('.quick-transport').waitFor();
      }
      if (!await visible('.quick-transport').isVisible()) await page.goBack();
      await page.goBack();
      assert.equal(await visible('#floorValue').inputValue(), '3');
      await act('showCarry');
      assert.equal(await visible('[data-act=liftRide]').getAttribute('aria-pressed'), 'true');
    }
    await act(index ? 'liftRide' : 'stairsOnly');
    await continueCarryDetails(page);
  };
  try {
    await page.goto(ORIGIN);
    if (van) {
      await tap('.truck');
      await address(0);
      await address(1);
      await tap('[data-act=vanOption][data-value=together]');
    } else {
      await tap('[data-value="11~20평"]');
      await tap('[data-value=포장이사]');
      await act('deferDate');
      await address(0);
    }
    await carry(0);
    if (!van) await address(1);
    await carry(1);
    if (van) {
      await addCargo(page, '책상');
      await act('cargoDone');
      await tap('#dateValue');
      await page.locator('[data-tool=day]:enabled').last().tap();
      await page.getByText('이 날짜로 선택').tap();
    }
    if (!van && !usePreviousBuild) await act('finishPackingInventory');
    await page.locator('.review-route').waitFor();
    await act('unit0');
    const original = await visible('[data-field=detail0]').inputValue();
    assert.equal(original, '301호');
    await visible('[data-field=detail0]').fill('305호');
    await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
    await act('unit0');
    assert.equal(await visible('[data-field=detail0]').inputValue(), '305호');
    await visible('[data-field=detail0]').fill('909호');
    await page.goBack();
    await visible('.review-answers').waitFor();
    await act('quickDial');
    await visible('dialog[data-sheet=dial]').waitFor();
    await page.goBack();
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    assert.match(await visible('.review-answers').innerText(), /305호/);

    await act('transport1');
    await act('unsureTransport');
    const preparation = page.locator('#reviewQuestions details');
    await preparation.locator('summary').tap();
    const savedQuestions = await preparation.locator('.follow-ups').innerText();
    assert(savedQuestions.includes('도착지 운반 방법'));
    if (process.env.SHOTS) await preparation.screenshot({path:process.env.SHOTS + (van ? '/van-preparation.png' : '/packing-preparation.png')});
    assert.equal(await preparation.locator('[data-tool=savePlan]').count(), 0);
    await tool('more');
    await tool('library');
    await tool('savePlan');
    await page.locator('.saved-status').waitFor();
    await tool('restore');
    await visible('.review-answers').waitFor();
    await tool('more');
    await tool('pauseMenu');
    await act('pause');
    await visible('.paused-page').waitFor();
    await page.reload();
    await visible('.paused-page').waitFor();
    await act('resume');
    await visible('.review-sheet').waitFor();
    await page.close();
    page = await context.newPage();
    await page.goto(ORIGIN);
    await tool('recent');
    await page.locator('.review-route').waitFor();
    const summary = await visible('.review-answers').innerText();
    for (const value of ['망원동', '305호', '연희동', '1201호']) assert(summary.includes(value), value);
    assert(!summary.includes('909호'));
    const reopened = page.locator('#reviewQuestions details');
    if (!await reopened.evaluate(node => node.open)) await reopened.locator('summary').tap();
    assert.equal(await reopened.locator('.follow-ups').innerText(), savedQuestions);
    await act('transport1');
    await act('liftRide');
    await visible('.review-answers').waitFor();
    assert(!await reopened.getByText('도착지 운반 방법').count());
    await act('contactSection');
    await visible('[data-person=name]').fill('가상 신청자');
    await visible('[data-person=phone]').fill('01000000000');
    await visible('[data-required]').check();
    await act('next');
    const receiptId = await visible('.receipt-id span').innerText();
    const staff = await context.newPage();
    await staff.goto(ORIGIN + '/?staff#' + readFileSync(STAFF_KEY, 'utf8').trim());
    await staff.locator('.staff-row').filter({ hasText: receiptId }).tap();
    const brief = await staff.locator('.case-paper').innerText();
    for (const value of [
      '망원동',
      '305호',
      '계단',
      '연희동',
      '1201호',
      '엘리베이터',
      van ? '책상' : '포장이사',
    ])
      assert(brief.includes(value), value + ' not found in staff brief');
    assert(!brief.includes('909호'));
    assert.deepEqual(errors, []);
    console.log(
      (van ? '용달' : '포장이사') +
        ' 수정·취소·본문/패널 뒤로가기·중지/새로고침·새 탭 재개·접수/직원 확인 통과',
    );
  } catch (error) {
    console.error(
      van ? '용달' : '포장이사',
      '현재 본문 단계',
      await page.locator('main').getAttribute('data-step'),
      '브라우저 오류',
      errors,
    );
    throw error;
  } finally {
    await context.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const van of [false, true]) await runJourney(browser, van);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
