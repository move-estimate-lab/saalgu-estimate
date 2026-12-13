const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
async function check(browser, width, height, reducedMotion) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    reducedMotion,
  });
  page.setDefaultTimeout(6000);
  await page.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(ORIGIN + '/')
      ? r.continue()
      : r.abort(),
  );
  await page.goto(ORIGIN);
  const el = (q) => page.locator(q + ':visible').first();
  const wait = () => page.waitForTimeout(reducedMotion === 'reduce' ? 80 : 450);
  const tap = async (q) => {
    await el(q).tap();
    await wait();
  };
  const root = '.call-options>summary',
    inner = '.verify>summary',
    body = el('.sheet-body');
  const top = () => body.evaluate((e) => e.scrollTop);
  const same = async (target) =>
    assert(Math.abs((await top()) - target) <= 2, JSON.stringify({ width, target, actual: await top() }));
  await tap('.truck');
  await tap('header [data-act=call]');
  await body.evaluate((e) => (e.scrollTop = e.scrollHeight));
  const initial = await top();
  await tap(root);
  const parent = await top();
  assert(parent >= initial);
  await tap(inner);
  assert((await top()) >= parent);
  const firstVerification = page.locator('dialog .verify [data-method]').first();
  assert(await firstVerification.evaluate(e => {
    const r = e.getBoundingClientRect(), body = e.closest('.sheet-body').getBoundingClientRect();
    return r.bottom > body.top && r.top < body.bottom;
  }));
  await tap(inner);
  await same(parent);
  await page.evaluate(() => {
    window.samples = [];
    document.addEventListener(
      'click',
      () => {
        const body = document.querySelector('.sheet-body'),
          start = performance.now();
        function sample() {
          window.samples.push(body.scrollTop);
          if (performance.now() - start < 350) requestAnimationFrame(sample);
        }
        sample();
      },
      { once: true, capture: true },
    );
  });
  await tap(root);
  await same(initial);
  const samples = await page.evaluate(() => [...new Set(window.samples)]);
  console.log(width, reducedMotion, samples);
  if (reducedMotion === 'reduce') assert(samples.length <= 2);
  else if (parent - initial > 3)
    assert(
      samples.some((v) => v > initial && v < parent),
      'close snapped to the end',
    );
  await tap(root);
  await tap('dialog.callback [data-act=dial]');
  await tap('dialog[data-sheet=dial] .sheet-close');
  assert(await el(root).evaluate((e) => e.parentElement.open));
  await same(parent);
  await tap(root);
  await same(initial);
  const terms = '[data-act=terms]';
  await el(terms).scrollIntoViewIfNeeded();
  const beforeTerms = await top();
  await tap(terms);
  await tap(terms);
  await same(beforeTerms);
  await tap(terms);
  await tap('.individual .consent-row details > summary');
  await tap('dialog.callback [data-act=dial]');
  await tap('dialog[data-sheet=dial] .sheet-close');
  const restoredTerms = el(terms);
  assert.equal(await restoredTerms.getAttribute('aria-expanded'), 'true');
  assert.equal(await restoredTerms.innerText(), '접기');
  assert(await restoredTerms.evaluate(button => {
    const content = document.getElementById(button.getAttribute('aria-controls'));
    return content && !content.hidden && content.querySelector('.consent-row details').open;
  }));
  await tap(terms);
  // A deliberate scroll after opening takes precedence over the saved position.
  const plan = 'dialog.callback .requests>summary';
  await el(plan).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await tap(plan);
  await el(plan).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  const box = await body.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  if (WK) {
    // Mobile WebKit has no Playwright wheel input. Simulate a finger scroll.
    await body.evaluate(el => {
      el.dispatchEvent(new Event('touchmove', {bubbles:true}));
      el.scrollTop += 28;
    });
  } else await page.mouse.wheel(0, 28);
  await wait();
  const manual = await top();
  await tap(plan);
  const maxScroll = await body.evaluate(el => Math.max(0, el.scrollHeight - el.clientHeight));
  await same(Math.min(manual, maxScroll));
  await page.close();
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    await Promise.all(
      ['reduce', 'no-preference'].flatMap((m) =>
        [
          [320, 390],
          [360, 740],
          [390, 844],
        ].map(([w, h]) => check(browser, w, h, m)),
      ),
    );
  } finally {
    await browser.close();
  }
})();
