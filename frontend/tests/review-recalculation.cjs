const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { visibleScreen } = require('./support/visible-screen.cjs');
const { settledPosition } = require('./support/settled-position.cjs');

// Answer only with controls that are visible. Hold the rate request open
// so a fast loopback connection cannot hide a stale or speculative price.
exercise('review-rates', async ({ page, shot }) => {
  async function see() {
    await page.waitForTimeout(330);
    const frame = await page.evaluate(visibleScreen);
    assert.equal(frame.clipped, false);
    return frame;
  }
  async function hit(pattern) {
    const frame = await see();
    const button = frame.controls.find(c => pattern.test(c.text));
    assert(button, 'not visible ' + pattern + ' in ' + frame.text);
    await page.touchscreen.tap(button.x, button.y);
  }
  const summary = page.locator('#reviewQuestions summary');
  const price = page.locator('.review-pricing');
  const rates = () => price.locator('.rate-choice strong').allInnerTexts();
  const unchanged = async (anchor, top) => {
    await settledPosition(anchor);
    assert(Math.abs((await anchor.boundingBox()).y - top) <= 2, 'reading position moved');
  };
  const selected = page.locator('.review-answers [data-act=editService]');
  await hit(/평수를 잘 모르겠어요/);
  await hit(/^아직 모르겠어요/);
  await hit(/^아직 미정/);
  await hit(/^나중에 입력/);
  await hit(/^나중에 입력/);
  await hit(/^나중에 정/);
  await price.waitFor();
  await settledPosition(price);
  const before = await see();
  const cues = before.controls.filter(c => /계약서.*면적/.test(c.text));
  assert.equal(cues.length, 1, 'the first task must appear exactly once');
  assert(before.controls.some(c => /이 기기에 저장/.test(c.text)));
  assert(before.controls.some(c => /상담받기/.test(c.text)));
  assert.match(await summary.innerText(), /확인할 항목 6개/);
  const initial = await rates();
  assert.equal(initial.length, 3);
  await shot('before');

  // A short phone offers the checklist in the spare price slot.
  // Larger screens have room for the direct edit next to the other tasks.
  await hit(/계약서.*면적/);
  if (await summary.evaluate(el => el.parentElement.open)) await hit(/^평수/);
  await page.locator('dialog[open]').waitFor();
  await page.goBack();
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  await see();
  assert.deepEqual(await rates(), initial);
  assert.match(await summary.innerText(), /확인할 항목 6개/);
  const focus = () => page.evaluate(() => document.activeElement.dataset.value);
  assert.equal(await focus(), 'edit0');

  if (!(await summary.evaluate(el => el.parentElement.open))) await hit(/^확인할 항목 6\s*개/);
  const target = page.locator('#reviewQuestions details [data-value=edit0]');
  // Opening at the bottom of a short viewport should reveal the first action.
  await settledPosition(target);
  const top = (await target.boundingBox()).y;
  await hit(/^평수/);
  const pending = Promise.withResolvers();
  await page.route('**/api/preview', async route => {
    assert.equal(new URL(route.request().url()).origin, process.env.ORIGIN);
    await pending.promise;
    await route.continue();
  });
  await hit(/^11~20평/);
  try {
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    await page.locator('.review-pricing[aria-busy=true]').waitFor();
    const during = await see();
    assert.deepEqual(await rates(), initial);
    for (const amount of initial) assert(during.text.includes(amount), 'lost pending ' + amount);
    assert.match(await summary.innerText(), /확인할 항목 5개/);
    await shot('pending');
  } finally {
    pending.resolve();
  }
  await page.locator('.review-pricing[aria-busy=true]').waitFor({state:'hidden'});
  const after = await see();
  const updated = await rates();
  assert.notDeepEqual(updated, initial);
  for (const amount of updated) assert(after.text.includes(amount), 'off-screen ' + amount);
  assert.match(await selected.innerText(), /이사 종류 미정|방식 미정|상담 후 결정/);
  assert.equal(await focus(), 'editService');
  await unchanged(page.locator('#reviewQuestions details [data-value=editService]'), top);
  await shot('revised');
}).catch(error => { console.error(error); process.exitCode = 1; });
