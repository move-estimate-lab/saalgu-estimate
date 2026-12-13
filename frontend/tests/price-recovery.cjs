// A price outage must not cover the next answer or displace the consultation
// action. Tap actual hit points. This suite has no intake or contact request.
const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { deferTripDetails } = require('./chat-trip-answers.cjs');

async function hit(page, target) {
  const label = (await target.textContent()).trim();
  const point = await target.evaluate((button) => {
    const r = button.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    return button.contains(document.elementFromPoint(x, y)) ? { x, y } : undefined;
  });
  assert(point, 'blocked: ' + label);
  await page.touchscreen.tap(point.x, point.y);
}

async function check({ page, at, tap, act, shot }, van) {
  let failed = true;
  let completed = 0;
  await page.route('**/api/preview', (r) => {
    assert.equal(new URL(r.request().url()).origin, process.env.ORIGIN);
    if (failed) return r.fulfill({ status: 503, json: {} });
    completed++;
    return r.continue();
  });
  const retry = page.locator('[data-retry-quote=page]:visible');
  const ready = () => page.waitForTimeout(330);
  const pos = () =>
    page.evaluate(() => {
      const action = document.querySelector('.dock-step [data-act=contactSection]');
      const price = document.querySelector('#reviewPrice');
      const values = [scrollY, price.getBoundingClientRect().top];
      for (const el of [action, document.querySelector('.quote-dock')]) {
        const rect = el.getBoundingClientRect();
        values.push(rect.x, rect.top, rect.width, rect.height);
      }
      return values;
    });
  if (van) {
    await tap('.truck');
    await act('deferOrigin');
    await act('pending');
    await tap('[data-act=vanOption][data-value=unsure]');
    await act('cargoDone');
    await hit(page, at('[data-act=deferDate]'));
    await deferTripDetails(page);
  } else {
    await tap('[data-value="11~20평"]');
    await tap('[data-value="포장이사"]');
    await retry.first().waitFor();
    await ready();
    await shot('schedule-failed');
    const deferred = at('[data-act=deferDate]');
    await hit(page, deferred);
    for (const action of ['deferOrigin', 'pending', 'confirmChatItems']) await act(action);
    await page.getByRole('button', { name: '없어요', exact: true }).tap();
  }
  const summary = page.locator('.review-pricing');
  await summary.locator('[data-retry-quote=page]').waitFor();
  await ready();
  await shot('failed');
  const before = await pos();
  const invoice = await page.locator('.review-answers').innerText();
  assert.equal(await retry.count(), 1, 'two price actions');
  const control = summary.locator('[data-retry-quote=page]');
  const action = at('.dock-step [data-act=contactSection]');
  const stable = await action.innerText();
  failed = false;
  if (van) {
    await page.context().setOffline(true);
    await page.waitForFunction(() => !navigator.onLine);
    await page.context().setOffline(false);
  } else await hit(page, control);
  await retry.waitFor({ state: 'hidden' });
  await ready();
  await shot('restored');
  assert.equal(completed, 1);
  assert.equal(await page.locator('.review-answers').innerText(), invoice);
  assert.equal(await action.innerText(), stable);
  const after = await pos();
  const maxChange = Math.max(...before.map((v, i) => Math.abs(v - after[i])));
  assert(maxChange <= 1, JSON.stringify({ before, after }));
  console.log('recovered', van ? 'online' : 'tap', 'offset', maxChange);
}
(async () => {
  for (const van of [false, true]) await exercise('recovery-' + (van ? 'van' : 'pack'), (ctx) => check(ctx, van));
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
