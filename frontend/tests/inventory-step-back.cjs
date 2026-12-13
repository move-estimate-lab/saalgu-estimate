const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const width of [320, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 740 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(5000);
      await page.goto(ORIGIN);
      const tap = (selector) =>
        page
          .locator(selector + ':visible')
          .first()
          .tap();
      for (const selector of [
        '[data-value="11~20평"]',
        '[data-value=포장이사]',
        '.dock-amount',
        '[data-tool=inventory]',
      ])
        await tap(selector);
      const panel = page.locator('#choiceSheet');
      const answer = (name) => panel.getByRole('button', { name, exact: true }).tap();
      const desk = () => tap('[data-item-icon=책상]');
      const closed = () => panel.waitFor({ state: 'hidden' });
      await tap('[data-item-icon=침대]');
      const selectedButtons = () => panel.locator('.choice-options [aria-current=true]').allTextContents();
      await answer('일반침대');
      await answer('라지킹');
      await answer('이전 단계');
      await answer('수납형침대');
      assert.deepEqual(await selectedButtons(), []);
      await page.goBack();
      assert.deepEqual(await selectedButtons(), ['일반침대']);
      await answer('일반침대');
      assert.deepEqual(await selectedButtons(), ['라지킹']);
      await answer('이전 단계');
      await answer('수납형침대');
      await answer('퀸');
      await answer('이전 단계');
      assert.deepEqual(await selectedButtons(), ['수납형침대']);
      await answer('닫기');
      await closed();
      await desk();
      if (SHOTS && width === 390) await page.screenshot({ path: SHOTS + '/type.png' });
      await answer('규격만 입력');
      assert(await panel.getByRole('button', { name: '담기' }).isDisabled());
      await answer('120cm');
      assert.equal(await page.locator('.item-row').count(), 0);
      await page.goBack();
      assert.equal(await panel.locator('h2').innerText(), '책상 종류');
      const picked = () => panel.locator('.choice-options button[aria-current=true]').allTextContents();
      assert.deepEqual(await picked(), ['규격만 입력']);
      await answer('기본 책상');
      await answer('잘 모르겠어요');
      assert.deepEqual(await picked(), ['잘 모르겠어요']);
      await answer('이전 단계');
      assert.deepEqual(await picked(), ['기본 책상']);
      await answer('기본 책상');
      assert.deepEqual(await picked(), ['잘 모르겠어요']);
      await page.goBack();
      assert.deepEqual(await picked(), ['기본 책상']);
      await answer('모션데스크');
      assert(await panel.getByRole('button', { name: '담기' }).isDisabled());
      await answer('140cm');
      await answer('닫기');
      await closed();
      assert.equal(await page.locator('.item-row').count(), 0);

      await desk();
      await answer('규격만 입력');
      await answer('120cm');
      if (SHOTS && width === 390) await page.screenshot({ path: SHOTS + '/size.png' });
      await answer('담기');
      await closed();
      const field = page.getByRole('button', { name: /^책상 종류와 규격,/ });
      assert.match(await field.innerText(), /120cm · 종류 미정/);
      await field.tap();
      await answer('규격 변경');
      await answer('180cm');
      await page.keyboard.press('Escape');
      await closed();
      assert.match(await field.innerText(), /120cm · 종류 미정/);
      await tap('[data-tool=confirmItems]');
      const reminder = page.locator('[data-save-reminder]');
      await reminder.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();
      await reminder.getByRole('button', { name: '없어요', exact: true }).tap();
      await tap('.dock-amount');
      await tap('[data-tool=inventory]');
      assert.match(await field.innerText(), /120cm · 종류 미정/);
      await field.tap();
      await answer('잘 모르겠어요');
      await closed();
      assert.match(await field.innerText(), /120cm/);
      await field.tap();
      await answer('규격 변경');
      await answer('잘 모르겠어요');
      await answer('적용');
      await closed();
      assert.doesNotMatch(await field.innerText(), /120cm/);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
