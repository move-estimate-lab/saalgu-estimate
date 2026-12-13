const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

// Sample the background on every painted frame, not just after the dialog
// disappears. Use the button's actual screen coordinates, with no auto scroll.
exercise('lookup', async ({ page, viewport, shot, tap, act }) => {
  await page.route('**/api/address-search', (route) =>
    route.fulfill({ json: { provider: 'local', places: [], more: false } }),
  );
  await tap('.truck');
  const entry = page.locator('#chatStreet');
  const trigger = page.locator('main .address-search-trigger');
  const dialog = page.locator('#postalLookup[open]');
  const input = page.frameLocator('#inlineSearch').getByRole('searchbox');
  for (const stop of ['origin', 'destination']) {
    await trigger.waitFor();
    const draft = stop === 'origin' ? '' : '서울특별시 강남구 미완성 주소';
    if (draft) await entry.fill(draft);
    await shot(stop + '-before');
    await page.waitForTimeout(200);
    const point = await trigger.evaluate((button) => {
      const selectors = [
        'header',
        '.question-progress',
        '#chat-question',
        '#chatStreet',
        '.address-search-trigger',
        '.quote-dock',
        '#estimateSummary',
        '.company',
      ];
      const elements = selectors.map((query) => document.querySelector(query));
      const positions = () => {
        const values = [scrollY, document.documentElement.scrollHeight];
        for (const el of elements) {
          if (!el || !el.isConnected) return [];
          const { left, top, width, height } = el.getBoundingClientRect();
          values.push(left, top, width, height);
        }
        return values;
      };
      const before = positions();
      let moved = 0,
        lost = false,
        frames = 0,
        raf;
      function sample() {
        const next = positions();
        if (!next.length) lost = true;
        else moved = Math.max(moved, ...next.map((value, i) => Math.abs(value - before[i])));
        frames++;
        raf = requestAnimationFrame(sample);
      }
      sample();
      window.finishStreetCheck = () => {
        cancelAnimationFrame(raf);
        return { lost, moved, frames, focus: document.activeElement === button };
      };
      const r = button.getBoundingClientRect();
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      return { x, y, visible: button.contains(document.elementFromPoint(x, y)) };
    });
    assert(point.visible);
    await page.touchscreen.tap(point.x, point.y);
    await dialog.waitFor();
    await input.waitFor();
    assert(await dialog.evaluate((el) => el.matches(':modal')));
    await input.fill('검색만 한 문구');
    await shot(stop + '-open');
    if (stop === 'origin') await dialog.getByRole('button', { name: '주소 검색 닫기' }).tap();
    else await page.goBack();
    await dialog.waitFor({ state: 'detached' });
    await shot(stop + '-closed');
    const sample = await page.evaluate(() => window.finishStreetCheck());
    console.log(viewport.width, stop, sample);
    assert(!sample.lost && sample.frames >= 2 && sample.moved <= 1 && sample.focus, JSON.stringify(sample));
    assert.equal(await entry.inputValue(), draft);
    if (stop === 'origin') {
      await entry.fill('서울 마포구 월드컵로 120');
      await act('sendChatStreet');
      await page.locator('[data-unit-address]').fill('503호');
      await act('continueVanAddress');
    }
  }
  // A reduced visible area models a keyboard. The search panel owns its
  // viewport and the caller must keep the unsent street on close.
  await trigger.tap();
  await input.waitFor();
  if (viewport.width < 760) {
    await page.setViewportSize({ width: viewport.width, height: Math.max(280, viewport.height - 285) });
    await page.waitForFunction(() => {
      const r = document.querySelector('#postalLookup')?.getBoundingClientRect();
      return r && Math.abs(r.height - visualViewport.height) < 2;
    });
    await shot('keyboard');
    await page.setViewportSize(viewport);
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert.equal(await entry.inputValue(), '서울특별시 강남구 미완성 주소');
  await page.goForward();
  await input.waitFor();
  assert.equal(await input.inputValue(), '검색만 한 문구');
  await page.goBack();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(await entry.inputValue(), '서울특별시 강남구 미완성 주소');
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
