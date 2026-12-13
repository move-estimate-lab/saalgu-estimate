const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
async function check(browser, reducedMotion) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion,
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(ORIGIN + '/')
      ? r.continue()
      : r.abort(),
  );
  await p.goto(ORIGIN);
  const el = (q) => p.locator(q + ':visible').first(),
    tap = (q) => el(q).tap();
  const settle = () => p.waitForTimeout(330);
  async function observe(q) {
    await p.evaluate((selector) => {
      window.frames = [];
      const start = performance.now();
      function frame() {
        const d = document.querySelector(selector);
        if (d?.open)
          frames.push([
            d.dataset.transition || 'still',
            Number(getComputedStyle(d).opacity),
            Math.round(d.getBoundingClientRect().top),
            d.innerText.length,
          ]);
        if (performance.now() - start < 900) requestAnimationFrame(frame);
      }
      frame();
    }, q);
  }
  async function verify(phase, slide = true) {
    await settle();
    const samples = await p.evaluate(() => window.frames);
    if (reducedMotion === 'reduce') return assert(!samples.some(([s]) => s === phase));
    const active = samples.filter(([s]) => s === phase);
    assert(active.length && active.every((x) => x[3] > 0), JSON.stringify(samples));
    if (phase !== 'change')
      assert(
        active.some((x) => x[1] > 0 && x[1] < 1),
        phase,
      );
    if (slide) assert(new Set(active.map((x) => x[2])).size > 1, phase);
  }
  await observe('dialog.callback');
  await tap('header [data-act=call]');
  await verify('enter');
  await el('[data-call=contactTime]').fill('평일 저녁');
  await observe('dialog[data-sheet=dial]');
  await tap('dialog [data-act=dial]');
  await verify('change');
  await tap('.sheet-close');
  await el('[data-call=contactTime]').waitFor();
  await settle();
  assert.equal(await el('[data-call=contactTime]').inputValue(), '평일 저녁');
  await observe('dialog.callback');
  await tap('[data-act=callReview]');
  await verify('exit');
  await p.locator('.review-answers').waitFor();
  await observe('dialog.callback');
  await tap('[data-act=returnToCall]');
  await verify('enter');
  await observe('dialog.callback');
  await tap('.sheet-close');
  await verify('exit');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  await observe('#quoteTools');
  await tap('header [data-tool=more]');
  await verify('enter');
  await observe('#quoteTools');
  await p.goBack();
  await verify('exit');
  assert.equal(await p.locator('dialog[open]').count(), 0);
  // Reverse a nested visit immediately, then reopen during the next history traversal.
  await tap('header [data-act=call]');
  await tap('dialog [data-act=dial]');
  await p.goBack();
  await p.goBack();
  await settle();
  assert.equal(await p.locator('dialog[open]').count(), 0);
  await p.goForward();
  await el('[data-call=contactTime]').waitFor();
  await p.goBack();
  await p.goForward();
  await settle();
  assert.equal(await el('[data-call=contactTime]').inputValue(), '평일 저녁');
  await p.goBack();
  await settle();
  assert.equal(await p.locator('dialog[open]').count(), 0);
  assert.deepEqual(errors, []);
  await p.close();
}
(async () => {
  const b = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    await Promise.all(['reduce', 'no-preference'].map((m) => check(b, m)));
  } finally {
    await b.close();
  }
})();
