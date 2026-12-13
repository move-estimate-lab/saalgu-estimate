const { openCargo, finishCargo } = require('./add-cargo.cjs');
// An undecided person can add only a desk and then pick a price. Opening a
// saved comparison or applying an alternative must never start a new date flow.
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
const assert = require('node:assert/strict');
const { settledPosition } = require('./support/settled-position.cjs');
const { mkdirSync } = require('node:fs');
const { addCargo } = require('./add-cargo.cjs');
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function exercise(browser, van, index) {
  const width = index === 2 ? 320 : 390;
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 800 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(5000);
  const caseId = ['C', van ? 'van' : 'home', index].join('-');
  const errors = [];
  const estimates = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== ORIGIN) return r.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return r.abort();
    }
    return r.continue();
  });
  page.on('response', async (r) => {
    if (!r.url().endsWith('/api/preview')) return;
    if (!r.ok()) {
      errors.push('preview ' + r.status());
      return;
    }
    try {
      // An older, empty-list preview may arrive after a resumed panel has
      // priced the desk. Compare the two offers for the same cargo only.
      const input = r.request().postDataJSON().conditions;
      if (input.inventory?.some(item => item.name === '책상' && item.count === 1)) {
        estimates.push((await r.json()).quote);
      }
    } catch {
      /* navigation cancelled an obsolete request */
    }
  });
  async function capture(stage) {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: SHOTS + '/' + caseId + '-' + stage + '.png', scale: 'css' });
  }
  const tap = (selector) =>
    page
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (action) => tap('[data-act=' + action + ']');
  const answers = page.locator('.review-answers');
  const review = page.locator('.review-rates');
  const row = review.locator('.rate-choice').nth(index);
  try {
    await page.goto(ORIGIN);
    if (van) await tap('.truck');
    else {
      await act('unknown');
      await tap('[data-key=type][data-value="상담 후 결정"]');
      await act('deferDate');
    }
    await act('deferOrigin');
    await act('pending');
    if (van) await tap('[data-act=vanOption][data-value=unsure]');
    await openCargo(page);
    await addCargo(page, '책상');
    if (!van) {
      await page.reload();
      await page.locator('[data-chat-question=cargo]').waitFor();
      assert.equal(await page.locator('.inventory-items .item-row').count(), 1);
    }
    await finishCargo(page);
    if (van) {
      await act('deferDate');

      await act('skipTripText');
      await tap('[data-act=answerRide][data-value=later]');
    }
    await review.waitFor();
    await page.waitForTimeout(350);
    assert.equal(await review.locator('.rate-choice').count(), 3);
    const comparison = await review.innerText();
    if (van) {
      assert.doesNotMatch(comparison, /포장이사|보관이사/);
      assert.match(comparison, /차량만[\s\S]*기사님과 함께[\s\S]*집 안까지/);
      assert.match(await answers.innerText(), /트럭 동승 · 미정/);
    } else {
      assert.match(comparison, /주방 짐·옷 포장 포함/);
      assert.doesNotMatch(comparison, /보관이사|단순 운송/);
    }
    const packing =
      !van && (await row.innerText()).includes('포장이사') && !(await row.innerText()).includes('반포장이사');
    const price = await row.locator('strong').innerText();
    await capture('before');
    const currentEstimate = estimates.findLast((q) => q.rangeOnly);
    assert(currentEstimate && currentEstimate.options.length === 3);
    await row.tap();
    await review.waitFor({ state: 'hidden' });
    await page.waitForTimeout(350);
    assert.equal(await page.locator('#dateQuestion:visible,#staffChoices:visible,dialog[open]').count(), 0);
    if (packing) {
      await page.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();
      await page.getByRole('button', { name: '나중에 확인할게요' }).tap();

      await answers.waitFor();
      assert.match(await answers.innerText(), /잔짐 · 나중에 확인/);
    }
    assert.equal(await page.locator('#reviewPrice').innerText(), price);
    const prepared = estimates.findLast((q) => !q.rangeOnly);
    assert(
      prepared &&
        prepared.low === currentEstimate.options[index].low &&
        prepared.high === currentEstimate.options[index].high,
    );
    const record = await answers.innerText();
    const desk = answers.locator('[data-tool=inventory] [role=listitem]').filter({ hasText: '책상' });
    assert.equal(await desk.getByText('1개', { exact: true }).count(), 1);
    assert.match(record, /날짜 선택\s*· 미정/);
    if (van) assert.match(record, /트럭 동승 · 미정/);
    await settledPosition(page.locator('#reviewPrice'));
    const bounds = await page.locator('#reviewPrice').boundingBox();
    assert(bounds.y >= 58 && bounds.y < 240, JSON.stringify(bounds));
    await capture('after');
    await page.reload();
    await page.locator('#reviewPrice').waitFor();
    assert.equal(await answers.innerText(), record);
    assert.equal(await page.locator('#reviewPrice').innerText(), price);
    if (van && index === 0) {
      const edit = page.locator('[data-chat-edit=chatRide]');
      for (const value of ['yes', 'no', 'later']) {
        await edit.tap();
        await tap('dialog[open] [data-act=answerRide][data-value=' + value + ']');
        await page.locator('dialog[open]').waitFor({ state: 'hidden' });
        assert.match(
          await page.locator('[data-chat-reply=ride]').innerText(),
          { yes: /동승을 희망/, no: /따로 이동/, later: /아직 미정/ }[value],
        );
      }
      assert.equal(await answers.innerText(), record);
    }
    assert.deepEqual(errors, []);
    console.log(caseId, price, 'kept answers, server preview, reload passed');
  } catch (e) {
    await capture('error');
    console.error(caseId, errors);
    throw e;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const index of [0, 1, 2])
      await Promise.all([false, true].map((van) => exercise(browser, van, index)));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
