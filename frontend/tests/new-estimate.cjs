const { openCargo, finishCargo } = require('./add-cargo.cjs');
// Start a second quote through the customer UI, without intake or login.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { addCargo } = require('./add-cargo.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
const base = new URL(ORIGIN);
assert(['localhost', '127.0.0.1'].includes(base.hostname));

// The original and the edited estimate must be usable independently after restoring one.
async function verifySavedEstimates(page, plans, review, shot) {
  const panel = page.locator('#quoteTools[open]');
  const packed = plans.filter({ hasText: '포장이사' });
  await review.locator('[data-tool=savedLibrary]').tap();
  await packed.getByRole('button', { name: '나란히 비교', exact: true }).tap();
  const changes = await panel.locator('dl[aria-label="달라진 조건"]').innerText();
  assert.match(changes, /포장이사/);
  assert.match(changes, /일반이사/);
  await shot('compare');
  await page.goBack();

  await packed.getByRole('button', { name: 'PDF 공유', exact: true }).tap();
  const picker = panel.locator('.share-estimate-trigger');
  const preview = panel.locator('.export-preview');
  assert.match(await picker.innerText(), /포장이사/);
  assert.match(await preview.innerText(), /포장이사/);
  await picker.tap();
  const choices = panel.getByRole('group', { name: '공유할 견적 선택' });
  await choices.waitFor();
  await shot('choices-for-export');
  await choices.getByRole('button').filter({ hasText: '작성 중인 견적' }).tap();
  assert.match(await preview.innerText(), /일반이사/);
  assert.doesNotMatch(await preview.innerText(), /포장이사/);
  await page.goBack();
  await plans.first().waitFor();
  await page.goBack();
  await panel.waitFor({ state: 'hidden' });
}

async function verify(browser, view, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: true,
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(4900);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== base.origin) return r.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const at = (q) => page.locator(q + ':visible').first();
  const tap = (q) => at(q).tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const item = (name) => tap('[data-value="' + name + '"]');
  const sheet = page.locator('dialog[data-estimate-sheet][open]');
  const review = page.locator('.review-answers');
  const countSaved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1') || '[]').length);
  const shot = async (name) => {
    if (SHOTS) {
      await page.waitForTimeout(220);
      await page.screenshot({
        path: join(SHOTS, view + '-' + width + '-new-' + name + '.png'),
        scale: 'css',
      });
    }
  };
  const start = async () => {
    await act('newEstimate');
    await sheet.locator('[data-act=blankEstimate]').waitFor();
    assert.equal(await sheet.locator('#sheetTitle').innerText(), '새 견적 만들기');
  };
  const goHome = async () => {
    await act('blankEstimate');
    await sheet.waitFor({ state: 'hidden' });
    await at('[data-key=size]').waitFor();
    assert.equal(await page.locator('[data-chat-reply]').count(), 0);
    assert.equal(await page.locator('[data-key=size][aria-pressed=true]').count(), 0);
  };
  try {
    await page.goto(new URL('/', base).href);
    await item('11~20평');
    await item('일반이사');
    await act('deferDate');
    await act('deferOrigin');
    await act('pending');
    await at('[data-chat-question=cargo] [data-act=addChatItems]').waitFor();
    assert.equal(await review.count(), 0);
    await openCargo(page);
    await addCargo(page, '책상');
    await finishCargo(page);
    await review.waitFor();
    const original = await review.innerText();
    assert.match(original, /책상/);
    assert.match(original, /11~20평.*일반이사/);
    assert.doesNotMatch(original, /잔짐 ·/);
    await shot('review');
    await start();
    await shot('choices');
    await page.goBack();
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(await review.innerText(), original);
    assert.equal(await countSaved(), 0);

    // A failed write must leave the original quote and the retry action on screen.
    await start();
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'saalgu.plans.1') {
          Storage.prototype.setItem = set;
          throw new DOMException('full', 'QuotaExceededError');
        }
        set.call(this, key, value);
      };
    });
    await act('blankEstimate');
    await sheet.getByRole('alert').filter({ hasText: /저장/ }).first().waitFor();
    await shot('retry');
    assert.equal(await countSaved(), 0);
    assert.equal(await review.innerText(), original);
    await act('copyEstimate');
    await sheet.locator('[data-value=포장이사]').waitFor();
    assert.equal(await countSaved(), 1);
    await sheet.locator('[data-value=포장이사]').tap();
    await sheet.locator('button[form][type=submit]').tap();
    await sheet.waitFor({ state: 'hidden' });
    await shot('packing');

    await page.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();
    await page.getByRole('button', { name: '없어요', exact: true }).tap();

    await review.waitFor();
    const changed = await review.innerText();
    assert.match(changed, /포장이사/);
    assert.match(changed, /잔짐 · 없어요/);
    assert.match(changed, /책상/);
    await start();
    await goHome();
    assert.equal(await countSaved(), 2);
    await page.reload();
    await at('[data-key=size]').waitFor();
    await shot('fresh');
    const savedButton = at('[data-tool=savedLibrary]');

    const rect = await savedButton.boundingBox();
    assert(rect && rect.y + rect.height / 2 < height, '저장함이 새 견적의 첫 화면 아래에 있음');

    await page.goBack();
    await review.waitFor();
    assert.match(await review.innerText(), /잔짐 · 없어요/);
    await page.goForward();
    await savedButton.waitFor();
    assert.equal(await review.count(), 0);
    await savedButton.tap();
    const plans = page.locator('#quoteTools[open] .saved-plans .saved-item');
    await plans.first().waitFor();
    assert.equal(await plans.count(), 2);
    await shot('archive');
    await plans.filter({ hasText: '일반이사' }).getByRole('button', { name: '불러오기' }).tap();
    await review.waitFor();
    const restored = await review.innerText();
    assert.match(restored, /11~20평.*일반이사/);
    assert.match(restored, /책상/);
    assert.doesNotMatch(restored, /포장이사|잔짐 · 없어요/);
    await shot('restored');
    await verifySavedEstimates(page, plans, review, shot);
    assert.equal(await review.innerText(), restored);
    assert.equal(await countSaved(), 2);
    await start();
    await goHome();
    assert.equal(await countSaved(), 2);
    await tap('.truck');
    await act('deferOrigin');
    await act('pending');
    await tap('[data-act=vanOption][data-value=vehicle]');
    await at('[data-chat-question=cargo] [data-act=addChatItems]').waitFor();
    assert.equal(await page.locator('.item-row').count(), 0);
    await act('cargoDone');
    await act('continueTrip');

    await act('skipTripText');
    await tap('[data-act=answerRide][data-value=no]');

    await review.waitFor();
    assert.doesNotMatch(await review.innerText(), /책상|포장이사|11~20평/);
    assert.equal(await countSaved(), 2);
    await shot('second');
    assert.deepEqual(errors, []);
    console.log(
      'PASS',
      view,
      width,
      'cancel, denied write, copy, packing questions, fresh, reopen, compare, export preview, van',
    );
  } catch (e) {
    console.error(view, width, errors, (await page.locator('body').innerText()).slice(-470));
    await shot('failure');
    throw e;
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const [width, height] of [
      [390, 800],
      [320, 480],
      [1280, 900],
    ]) {
      await verify(browser, 'chat', width, height);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
