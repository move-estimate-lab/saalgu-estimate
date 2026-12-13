// Run against the live Kakao postcode service using a mobile browser profile.
// Verify the first editable search field belongs to the provider.
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
(async () => {
  const playwright = require(PW);
  const browser = await playwright[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const page = await browser.newPage({
      ...playwright.devices[WK ? 'iPhone 13' : 'Pixel 7'],
      locale: 'ko-KR',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(9000);
    await page.goto(ORIGIN);
    await page.locator('.truck').tap();
    for (const [stop, query] of ['세종대로 110', '학동로 426'].entries()) {
      const trigger = page.getByRole('button', { name: '주소 검색', exact: true });
      await trigger.waitFor();
      {
        const street = page.getByRole('textbox', { name: '주소', exact: true });
        assert(await street.isVisible());
        const other = page.getByRole('button', { name: '나중에 입력할게요' });
        const [field, search, defer] = await Promise.all(
          [street, trigger, other].map((el) => el.boundingBox()),
        );
        assert(search.height >= 44 && defer.height >= 44);
        assert(field.y + field.height <= search.y);
        assert(Math.abs(search.y - defer.y) < 1 && search.x + search.width <= defer.x);
      }
      if (SHOTS && !stop) {
        await page.waitForTimeout(450);
        await page.screenshot({ path: SHOTS + '/address-entry.png', scale: 'css' });
      }
      await trigger.tap();
      const layer = page.getByRole('dialog', { name: stop ? '도착지 주소 검색' : '출발지 주소 검색' });
      await layer.waitFor();
      await page.locator('#inlineSearch').waitFor();
      assert(
        await layer.evaluate((el) => {
          const rect = el.getBoundingClientRect(),
            frame = el.querySelector('iframe').getBoundingClientRect();
          return (
            el.matches(':modal') &&
            Math.abs(rect.width - innerWidth) < 2 &&
            Math.abs(rect.height - visualViewport.height) < 2 &&
            Math.abs(frame.width - rect.width) < 2 &&
            frame.height > rect.height - 90 &&
            rect.left === 0 &&
            Math.abs(frame.bottom - rect.bottom) < 2
          );
        }),
        'Search dialog and its provider should occupy the mobile viewport',
      );
      assert.equal(await page.getByRole('button', { name: '나중에 전화받기' }).count(), 0);
      assert.equal(await layer.getByRole('button', { name: /^(직접 입력|나중에 입력)$/ }).count(), 0);
      let input;
      const readyBy = Date.now() + 15000;
      while (!input && Date.now() < readyBy) {
        for (const frame of page.frames()) {
          if (!/^https:\/\/[^/]*\.(kakao|daum)\.(com|net)\//.test(frame.url())) continue;
          const field = frame.locator('input:not([type=hidden]):visible').first();
          if (await field.isVisible()) {
            input = field;
            break;
          }
        }
        if (!input) await page.waitForTimeout(120);
      }
      assert(input, 'Kakao search box did not appear');
      await input.evaluate(
        (e) =>
          new Promise((resolve) => {
            const start = performance.now();
            function check() {
              if (e === document.activeElement || performance.now() - start > 650) resolve();
              else requestAnimationFrame(check);
            }
            check();
          }),
      );
      await page.keyboard.insertText(query);
      const focused = (await input.inputValue()) === query;
      console.log(stop ? 'Destination' : 'Origin', focused ? 'autofocused' : 'provider field tap required');
      if (!focused) {
        await input.tap();
        await input.fill(query);
      }
      if (SHOTS && !stop) await page.screenshot({ path: SHOTS + '/kakao.png', scale: 'css' });
      await input.press('Enter');
      // Wait for a provider result before navigating: earlier versions trapped Back in the iframe.
      const visibleResult = async () => {
        for (const frame of page.frames().slice(1)) {
          const row = frame.getByText(new RegExp(query)).first();
          if (await row.isVisible()) return row;
        }
      };
      const resultDeadline = Date.now() + 15000;
      while (!(await visibleResult()) && Date.now() < resultDeadline) await page.waitForTimeout(150);
      assert(await visibleResult());
      await page.waitForFunction(
        ({ q, key }) => JSON.parse(sessionStorage.getItem(key))?.pages[history.state.id]?.lookup === q,
        { q: query, key: 'progressDraft.chat' },
        { timeout: 10000 },
      );
      if (stop) await page.goBack();
      else await layer.getByRole('button', { name: '주소 검색 닫기' }).tap();
      await trigger.waitFor();
      await trigger.tap();
      await layer.waitFor();
      let selected = false;
      const deadline = Date.now() + 15000;
      while (!selected && Date.now() < deadline) {
        for (const frame of page.frames().slice(1)) {
          const row = frame.getByText(new RegExp(query)).first();
          if (await row.isVisible()) {
            if (SHOTS && !stop) await page.screenshot({ path: SHOTS + '/results.png', scale: 'css' });
            await row.click();
            selected = true;
            break;
          }
        }
        if (!selected) await page.waitForTimeout(150);
      }
      assert(selected, 'Live postcode service returned no selectable result for ' + query);
      await page.locator('[data-unit-address]').waitFor();
      const unit = page.locator('[data-unit-address]');
      await unit.fill('502호');
      await page.goBack();
      await trigger.waitFor();
      {
        const field = page.getByRole('textbox', { name: '주소', exact: true });
        assert((await field.inputValue()).includes(query), 'Selected street is missing on Back');
        await page.getByRole('button', { name: '주소 보내기', exact: true }).tap();
      }
      assert.equal(await unit.inputValue(), '502호');
      if (!stop) await page.locator('[data-act=continueVanAddress]').tap();
      console.log(stop ? 'Destination passed' : 'Origin passed');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
