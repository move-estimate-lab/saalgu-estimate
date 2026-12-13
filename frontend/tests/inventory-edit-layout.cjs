const assert = require('node:assert/strict');
const { PW, CHROME, WK, WIDTH, HEIGHT, ORIGIN, SCREEN } = process.env;
const { addCargo } = require('./add-cargo.cjs');
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const context = await browser.newContext({
      viewport: { width: Number(WIDTH || 390), height: Number(HEIGHT || 610) },
      reducedMotion: 'no-preference',
      hasTouch: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const panel = page.locator('#quoteTools[open]'),
      list = panel.locator('.inventory-scroll');
    await page.route('**/api/preview', async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.continue().catch(() => {});
    });
    await page.goto(ORIGIN);
    for (const selector of [
      '[data-value="11~20평"]',
      '[data-value=포장이사]',
      '.dock-amount',
      '[data-tool=inventory]',
    ])
      await page
        .locator(selector + ':visible')
        .first()
        .click();
    await list.waitFor();
    await page.locator('#quoteTools[open]:not([data-transition])').waitFor();
    async function measure(name, fn) {
      await page.evaluate(() => {
        const panel = document.querySelector('#quoteTools');
        const footer = panel.querySelector('.inventory-total');
        const list = panel.querySelector('.inventory-scroll');
        window.layoutSamples = [];
        function sample() {
          window.layoutSamples.push({
            top: footer.getBoundingClientRect().top,
            scroll: list.scrollTop,
            maxScroll: list.scrollHeight - list.clientHeight,
          });
          window.sampleFrame = requestAnimationFrame(sample);
        }
        sample();
      });
      await fn();
      await page.waitForTimeout(320);
      const movement = await page.evaluate(() => {
        cancelAnimationFrame(window.sampleFrame);
        const samples = window.layoutSamples;
        const startingScroll = samples[0].scroll;
        const footerPositions = samples.map(({ top }) => top);
        return {
          footerRange: Math.max(...footerPositions) - Math.min(...footerPositions),
          startingScroll,
          endingScroll: samples.at(-1).scroll,
          unexpected: Math.max(
            ...samples.map(({ scroll, maxScroll }) =>
              Math.abs(scroll - Math.min(startingScroll, maxScroll)),
            ),
          ),
        };
      });
      console.log(name, JSON.stringify(movement));
      assert(movement.footerRange <= 1, name + ' footer shift');
      assert(movement.unexpected <= 1, name + ' list jump');
    }
    for (const name of ['책상', '소파', '세탁기', '냉장고', '침대']) {
      await panel.locator('[data-item-icon="' + name + '"]').scrollIntoViewIfNeeded();
      await measure('add ' + name, () => addCargo(page, name));
    }
    const qty = panel.locator('[data-count-index]').last();
    await qty.scrollIntoViewIfNeeded();
    for (const a of ['plus', 'minus'])
      await measure(a, () =>
        panel
          .locator('[data-tool=' + a + ']')
          .last()
          .click(),
      );
    await measure('typing count', async () => {
      await qty.fill('');
      await page.waitForTimeout(140);
      await qty.fill('7');
      const spinner = panel.locator('.inventory-total [data-quote-spinner]');
      await spinner.waitFor();
      assert((await panel.locator('.inventory-total .quote-status').boundingBox()).height <= 1);
      await spinner.waitFor({ state: 'hidden' });
    });
    for (let i = 0; i < 3; i++) {
      const remove = panel.locator('[data-tool=deleteItem]').last();
      await remove.scrollIntoViewIfNeeded();
      await measure('delete', () => remove.click());
    }
    await list.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const save = panel.locator('[data-tool=confirmItems]:visible').first();
    await measure('open question', () => save.click());
    const rem = panel.locator('[data-save-reminder]');
    await measure('second question', () =>
      rem.getByRole('button', { name: '큰 짐은 이게 전부예요', exact: true }).click(),
    );
    await measure('resume list', () => panel.getByRole('button', { name: '목록으로 돌아가기' }).click());
    await measure('reopen question', () => save.click());
    await measure('box count', () => rem.getByRole('button', { name: '있어요', exact: true }).click());
    assert(!(await list.locator('#addItem button').first().isVisible()));
    const unit = rem.getByText('박스', { exact: true });
    assert(await unit.evaluate((el) => el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1));
    if (SCREEN) await page.screenshot({ path: SCREEN });
    await rem.getByRole('textbox', { name: '잔짐 예상 박스 수' }).fill('3');
    await panel.getByRole('button', { name: '저장', exact: true }).click();
    await page.close();
    const resumed = await context.newPage();
    await resumed.goto(ORIGIN);
    await resumed.locator('[data-tool=recent]:visible').first().click();
    await resumed.locator('.dock-amount:visible').first().click();
    await resumed.locator('[data-tool=inventory]:visible').first().click();
    const reopened = resumed.locator('#quoteTools[open]');
    assert.equal(await reopened.locator('[data-count-index]').count(), 2);
    await reopened.locator('[data-panel-packing] summary').click();
    const boxes = reopened.getByRole('textbox', { name: '잔짐 예상 박스 수' });
    assert.equal(await boxes.inputValue(), '3');
    await resumed.waitForTimeout(420);
    const yes = reopened.getByRole('radio', { name: '있어요', exact: true });
    const no = reopened.getByRole('radio', { name: '없어요', exact: true });
    const original = await yes.boundingBox();
    await no.tap();
    assert(!await boxes.isVisible());
    await yes.tap();
    await resumed.waitForTimeout(200);
    assert(Math.abs((await yes.boundingBox()).y - original.y) < 2, 'box choices moved after toggling');
    const countRect = await boxes.boundingBox();
    const toolbar = await reopened.locator('.inventory-heading').boundingBox();
    const footer = await reopened.locator('.inventory-total').boundingBox();
    assert(countRect.y >= toolbar.y + toolbar.height && countRect.y + countRect.height <= footer.y,
      'the new box count must be visible without scrolling');
    await boxes.fill('0');
    assert(await no.isChecked());
    await boxes.fill('8');
    assert(await yes.isChecked());
    assert.equal(await boxes.inputValue(), '8');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
