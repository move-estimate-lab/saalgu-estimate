const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 570 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(5000);
    await p.route('**/*', (r) =>
      r
        .request()
        .url()
        .startsWith(ORIGIN + '/')
        ? r.continue()
        : r.abort(),
    );
    await p.goto(ORIGIN);
    const tap = (q) =>
      p
        .locator(q + ':visible')
        .first()
        .tap();
    await tap('.truck');
    await tap('header [data-act=call]');
    const summary = p.locator('.call-options>summary');
    await summary.evaluate((h) => {
      h.addEventListener('click', () => {
        const d = h.parentElement,
          b = d.closest('.sheet-body'),
          start = performance.now();
        window.samples = [];
        function sample() {
          window.samples.push([d.offsetHeight, b.scrollTop, h.getBoundingClientRect().top]);
          if (performance.now() - start < 300) requestAnimationFrame(sample);
        }
        sample();
      });
    });
    for (const open of [true, false]) {
      await summary.tap();
      await p.waitForTimeout(360);
      const samples = await p.evaluate(() => window.samples);
      const [first, scroll] = samples[0],
        [last, end] = samples.at(-1);
      assert.equal(last > first, open);
      assert(
        samples.some(
          ([height, y]) =>
            height > Math.min(first, last) &&
            height < Math.max(first, last) &&
            y > Math.min(scroll, end) &&
            y < Math.max(scroll, end),
        ),
        'height and scroll must move together',
      );
    }
    // Reverse twice during a transition. Keep the original reading position.
    const result = await summary.evaluate(async (h) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
        body = h.closest('.sheet-body'),
        start = body.scrollTop;
      for (const ms of [70, 60, 300, 300]) {
        h.click();
        await wait(ms);
      }
      return [h.parentElement.open, body.scrollTop - start, !!body.querySelector('[data-fold-motion]')];
    });
    assert.deepEqual(result, [false, 0, false]);
    // Tap the original coordinates while a new row moves under the finger.
    const box = await summary.boundingBox();
    const repeat = () => p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await repeat();
    await p.waitForTimeout(75);
    await repeat();
    await p.waitForTimeout(300);
    assert(
      await summary.evaluate((h) => !h.parentElement.open && !h.parentElement.querySelector('details[open]')),
    );
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await summary.press('Enter');
    await p.waitForTimeout(80);
    assert(await summary.evaluate((h) => h.parentElement.open && !h.parentElement.getAnimations().length));
  } finally {
    await browser.close();
  }
})();
