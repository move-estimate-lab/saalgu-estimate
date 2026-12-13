const { openCargo, finishCargo } = require('./add-cargo.cjs');
// Aim at a visible item during entrance and tap that point after the sheet settles.
// A locator click would follow the moving button, hiding accidental selection of the row below.
const assert = require('node:assert/strict');
const { addCargo } = require('./add-cargo.cjs');
const { PW, CHROME, WK, ORIGIN } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function check(browser, width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: true,
    reducedMotion: 'no-preference',
  });
  context.setDefaultTimeout(6000);
  try {
    const start = await context.newPage();
    await start.goto(ORIGIN);
    await start.locator('[data-value="11~20평"]').tap();
    await start.locator('[data-value=일반이사]').tap();
    for (const action of ['deferDate', 'deferOrigin', 'pending'])
      await start
        .locator('[data-act="' + action + '"]:visible')
        .first()
        .tap();
    await openCargo(start);
    await addCargo(start, '책상');
    await finishCargo(start);
    const review = start.locator('.review-answers');
    await review.getByRole('button', { name: '이 기기에 저장', exact: true }).tap();
    await review.locator('[data-tool=savedLibrary]').waitFor();
    await start.close();

    const page = await context.newPage();
    await page.goto(ORIGIN);
    await page
      .getByRole('button', { name: /견적 다시 보기/ })
      .first()
      .tap();
    await page.evaluate(() => {
      window.washerPoint = new Promise((resolve) => {
        function sample() {
          const panel = document.querySelector('#quoteTools[open]');
          const item = panel?.querySelector('[data-item-icon="세탁기"]');
          if (item && Number(getComputedStyle(panel).opacity) >= 0.2) {
            const box = item.getBoundingClientRect();
            const x = box.x + box.width / 2,
              y = box.y + box.height * 0.75;
            if (item.contains(document.elementFromPoint(x, y))) return resolve({ x, y });
          }
          requestAnimationFrame(sample);
        }
        sample();
      });
    });
    await page.locator('.review-answers [data-tool=inventory]').tap();
    await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
    const point = await page.evaluate(() =>
      Promise.race([window.washerPoint, new Promise((resolve) => setTimeout(() => resolve(null), 1000))]),
    );
    assert(point, '세탁기 버튼이 화면에 보이지 않음');
    await page.touchscreen.tap(point.x, point.y);
    await page.locator('#choiceSheet').waitFor();
    assert.match(await page.locator('#choiceTitle').innerText(), /세탁기/);
    console.log(width, height, '재방문 후 첫 터치로 세탁기 종류 선택 열림');
  } finally {
    await context.close();
  }
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const [width, height] of [
      [1280, 900],
      [390, 800],
      [320, 480],
    ])
      await check(browser, width, height);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
