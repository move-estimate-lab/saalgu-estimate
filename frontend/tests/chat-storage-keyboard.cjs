// Playwright on a desktop does not open a phone IME. Drive real touch events
// while modelling both browser behaviours: a shorter page and a shorter,
// panned visual viewport with the layout viewport left at its original size.
const assert = require('node:assert/strict');
// Include a short phone with the address bar open and inline close active.
process.env.SIZES ||= '320x416,320x480,390x800,1280x900';
const { exercise } = require('./support/estimate-session.cjs');
const { chooseDate } = require('./calendar-field.cjs');
const { settledPosition } = require('./support/settled-position.cjs');

async function visiblePoint(control) {
  const point = await control.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const top = visualViewport.offsetTop;
    const inView =
      r.top >= top - 0.5 &&
      r.bottom <= top + visualViewport.height + 0.5 &&
      r.left >= 0 && r.right <= innerWidth &&
      [r.top + 1, r.top + r.height / 2, r.bottom - 1].every((y) => el.contains(document.elementFromPoint(x, y)));
    return { x, y: r.top + r.height / 2, height: r.height, inView };
  });
  assert(point.inView, String(control) + ' is covered ' + JSON.stringify(point));
  return point;
}

// An input can still be tapped at the centre even if the panel close
// button is covering the last part of a Hangul composition.
async function checkClearance(input, close) {
  const field = await input.boundingBox();
  const button = await close.boundingBox();
  assert(field && button);
  assert(
    field.x + field.width <= button.x || button.x + button.width <= field.x ||
    field.y + field.height <= button.y || button.y + button.height <= field.y,
    'the close button overlaps ' + input,
  );
}

async function tapInPlace(page, control) {
  const point = await visiblePoint(control);
  // Locator.tap would scroll a partially covered control and hide the failure.
  await page.touchscreen.tap(point.x, point.y);
}

async function visualArea(page, height, top, closeOnBlur = false) {
  await page.evaluate(({ height, top, closeOnBlur }) => {
    const vv = visualViewport;
    function restore() {
      for (const key of ['height', 'offsetTop', 'pageTop']) delete vv[key];
      vv.dispatchEvent(new Event('resize'));
      vv.dispatchEvent(new Event('scroll'));
    }
    if (height === null) return restore();
    // Losing focus during a press can expand the viewport before click.
    if (closeOnBlur) document.activeElement.addEventListener('blur', restore, { once: true });
    const resized = vv.height !== height;
    const moved = vv.offsetTop !== top;
    Object.defineProperties(vv, {
      height: { value: height, configurable: true },
      offsetTop: { value: top, configurable: true },
      pageTop: { get: () => scrollY + top, configurable: true },
    });
    if (resized) vv.dispatchEvent(new Event('resize'));
    if (moved) vv.dispatchEvent(new Event('scroll'));
  }, { height, top, closeOnBlur });
}

async function scheduleKeyboard({ page, tap, act, packing, viewport, shot }, van) {
  if (van) {
    await tap('.truck');
    await act('deferOrigin');
    await act('pending');
    await tap('[data-act=vanOption][data-value=vehicle]');
    await act('cargoDone');
    await act('continueTrip');
    await act('skipTripText');
    await tap('[data-act=answerRide][data-value=no]');
  } else {
    await packing();
    await act('finishPackingInventory');
  }
  const review = page.locator('.review-answers');
  const open = () => tap('.review-answers [data-act=storagePlan]');
  const dialog = page.locator('dialog[data-estimate-sheet][open]');
  const save = dialog.getByRole('button', { name: '일정 저장', exact: true });
  const close = dialog.getByRole('button', { name: '닫기', exact: true });
  const departure = dialog.getByRole('textbox', { name: '출발 희망 시간' });
  const arrival = dialog.getByRole('textbox', { name: '도착 희망 시간' });
  const day = dialog.locator('[data-field=pickupDate]');
  const height = Math.max(168, viewport.height - 320);
  const offset = Math.min(106, viewport.height - height);
  await settledPosition(review);
  await tap('.review-answers [data-act=revisedate]');
  const failPreview = van && viewport.width === 320;
  const retry = dialog.getByRole('button', { name: '예상액 다시 확인', exact: true });
  if (failPreview) await page.route('**/api/preview', (route) => route.fulfill({ status: 503 }));
  await dialog.getByRole('button', { name: '보관 후 받기', exact: true }).tap();
  if (failPreview) await retry.waitFor();
  if (!van) {
    await dialog.getByRole('button', { name: '오늘', exact: true }).tap();
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' })
      .format(new Date(Date.now() + 2 * 86400000));
    await chooseDate(page, day, date);
  }
  await departure.fill('오전 9시');
  await settledPosition(arrival);
  const initial = await visiblePoint(save);
  const background = await page.evaluate(() => scrollY);
  await tapInPlace(page, arrival);
  for (const top of [0, offset, 0]) {
    await visualArea(page, height, top);
    await settledPosition(arrival);
    assert(await arrival.evaluate((el) => document.activeElement === el));
    await visiblePoint(arrival);
    await visiblePoint(day);
    await visiblePoint(close);
    await checkClearance(arrival, close);
    assert((await visiblePoint(save)).height >= 44);
    assert.equal(await page.evaluate(() => scrollY), background);
    const dayVisible = await dialog.getByRole('group', { name: '받는 날', exact: true }).evaluate((group) =>
      [...group.querySelectorAll('span')].some((el) => {
        if (!el.textContent.endsWith('받는 날')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 12 && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }),
    );
    assert(dayVisible, 'the delivery field lost its day label');
  }
  await page.keyboard.insertText('오후 3시');
  assert.equal(await arrival.inputValue(), '오후 3시');
  await shot('typing');
  if (failPreview) {
    await page.unroute('**/api/preview');
    const before = await visiblePoint(save);
    const response = page.waitForResponse((r) => r.url().endsWith('/api/preview') && r.ok());
    await tapInPlace(page, retry);
    await response;
    await retry.waitFor({ state: 'hidden' });
    await settledPosition(arrival);
    assert(Math.abs((await visiblePoint(save)).y - before.y) <= 1, 'retry moved Save');
    assert(await arrival.evaluate((el) => document.activeElement === el));
    await visiblePoint(arrival);
  }
  await visualArea(page, null, 0);
  await settledPosition(arrival);
  const restored = await visiblePoint(save);
  assert(Math.abs(initial.y - restored.y) <= 1, 'footer did not return');
  assert.equal(await arrival.inputValue(), '오후 3시');
  assert.equal(await page.evaluate(() => scrollY), background);

  // Some Android WebViews restore the full height only after the editor
  // unmounts. Others expand on blur, between pointerdown and click.
  if (van) await visualArea(page, height, offset, true);
  else await page.setViewportSize({ width: viewport.width, height });
  await settledPosition(arrival);
  await tapInPlace(page, save);
  await dialog.waitFor({ state: 'hidden' });
  if (van) await visualArea(page, null, 0);
  else await page.setViewportSize(viewport);
  await settledPosition(review);
  const start = review.locator('[data-act=revisedate]');
  const end = review.locator('[data-act=storagePlan]');
  assert.match(await start.innerText(), /오전 9시/);
  assert.match(await end.innerText(), /오후 3시/);
  await visiblePoint(start);
  await visiblePoint(end);
  await shot('saved');
  await page.reload();
  await open();
  await settledPosition(arrival);
  assert.equal(await departure.inputValue(), '오전 9시');
  assert.equal(await arrival.inputValue(), '오후 3시');
  await tapInPlace(page, arrival);
  await page.setViewportSize({ width: viewport.width, height: Math.max(150, height - 18) });
  await settledPosition(arrival);
  await visiblePoint(arrival);
  await visiblePoint(save);
  await arrival.fill('저녁 6시');
  await tapInPlace(page, close);
  await page.setViewportSize(viewport);
  await dialog.waitFor({ state: 'hidden' });
  await open();
  assert.equal(await arrival.inputValue(), '오후 3시');
  assert.equal(await departure.inputValue(), '오전 9시');

  if (viewport.width === 320) {
    // Some browsers pan the WebView while reporting the full viewport.
    // The keyboard can leave just the last 120px above it visible.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'virtualKeyboard', { value: { overlaysContent: true }, configurable: true });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await settledPosition(arrival);
    await tapInPlace(page, arrival);
    await settledPosition(arrival);
    await arrival.selectText();
    await page.keyboard.insertText('오후 3시 반');
    assert.equal(await arrival.inputValue(), '오후 3시 반');
    await checkClearance(arrival, close);
    const field = await visiblePoint(arrival);
    const action = await visiblePoint(save);
    assert(action.y + action.height / 2 - (field.y - field.height / 2) <= 120, 'time and Save cannot be read together');
    await visiblePoint(day);
    await tapInPlace(page, save);
    await dialog.waitFor({ state: 'hidden' });
    await settledPosition(end);
    await visiblePoint(start);
    await visiblePoint(end);
    assert.match(await end.innerText(), /오후 3시 반/);
    await tapInPlace(page, end);
    await dialog.waitFor();
    assert.equal(await arrival.inputValue(), '오후 3시 반');
    assert.equal(await departure.inputValue(), '오전 9시');
  }
}

(async () => {
  for (const van of [false, true]) {
    await exercise(van ? 'keyboard-van' : 'keyboard-pack', (ctx) => scheduleKeyboard(ctx, van));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
