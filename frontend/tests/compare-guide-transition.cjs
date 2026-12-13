const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, WIDTH, HEIGHT, REDUCE } = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const viewport = { width: Number(WIDTH || 390), height: Number(HEIGHT || 760) };
    const page = await browser.newPage({
      viewport,
      hasTouch: true,
      isMobile: true,
      reducedMotion: REDUCE ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(3000);
    await page.goto(ORIGIN);
    await page.locator('[data-value="11~20평"]').first().tap();
    await page.locator('main [data-tool=compare]').tap();
    const dialog = page.locator('#quoteTools[open]');
    const back = dialog.locator('.panel-back');
    await dialog.locator('.compare-lead').waitFor();
    const roles = dialog.locator('.role-details');
    await roles.locator('summary').tap();
    await page.waitForTimeout(450);
    const body = dialog.locator('.tool-body');
    const readingTop = await body.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    assert(readingTop > 0);
    const expandedText = await roles.innerText();
    await page.evaluate(() => {
      window.samples = [];
      function sample() {
        const dialog = document.querySelector('#quoteTools'),
          body = dialog.querySelector('.tool-body'),
          last = dialog.querySelector('.panel-footer button') || body.querySelector('.guide-body > button:last-child');
        const positions = ['.tool-head', '.panel-back', '.panel-close']
          .map((selector) => {
            const r = dialog.querySelector(selector).getBoundingClientRect();
            return [r.x, r.y];
          })
          .flat();
        // Include scrollable content below the viewport when the comparison runs long.
        const remainingScroll = body.contains(last) ? body.scrollHeight - body.clientHeight - body.scrollTop : 0;
        const gap = dialog.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom + remainingScroll;
        window.samples.push({ positions, gap });
        window.frameId = requestAnimationFrame(sample);
      }
      sample();
    });
    async function tapCenter(locator) {
      const r = await locator.boundingBox();
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      await page.touchscreen.tap(x, y);
      return { x, y };
    }
    const recommend = dialog.getByRole('button', { name: '추천받기', exact: true });
    await tapCenter(recommend);
    await dialog.locator('.guide-answer').first().waitFor();
    await tapCenter(dialog.locator('.guide-answer').first());
    await dialog.getByRole('heading', { name: '새집에서 짐을 풀고 정리하는 일은요?' }).waitFor();
    const position = await tapCenter(back);
    await dialog.getByRole('heading', { name: '포장은 누가 할까요?' }).waitFor();
    await page.touchscreen.tap(position.x, position.y);
    await recommend.waitFor();
    async function checkReturn() {
      assert(await roles.evaluate(el => el.open));
      assert.equal(await roles.innerText(), expandedText);
      assert(Math.abs(await body.evaluate(el => el.scrollTop) - readingTop) <= 1);
      assert(await recommend.evaluate(el => document.activeElement === el));
    }
    await checkReturn();
    await page.waitForTimeout(250);
    await checkReturn();
    const measured = await page.evaluate(() => {
      cancelAnimationFrame(window.frameId);
      const s = window.samples;
      const range = (a) => [Math.min(...a), Math.max(...a)];
      return {
        movement: s[0].positions.map((_, i) => {
          const [lo, hi] = range(s.map((f) => f.positions[i]));
          return hi - lo;
        }),
        gaps: range(s.map((f) => f.gap)),
        frames: s.length,
        history: history.state.toolPath.map((r) => r.page),
      };
    });
    console.log(measured);
    assert.deepEqual(measured.history, ['compare']);
    assert(
      measured.movement.every((v) => v <= 1),
      'panel header or controls moved',
    );
    assert(
      measured.gaps.every((v) => Math.abs(v - 16) <= 1),
      'bottom padding changed during transition',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
