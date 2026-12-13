// Probe visible hit targets, not only DOM presence. No autofill or external services.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
const origin = new URL(ORIGIN);
assert(['localhost', '127.0.0.1'].includes(origin.hostname));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

async function walk(browser, font) {
  const viewport = { width: 320, height: font === 100 ? 480 : 568 };
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    isMobile: true,
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  const errors = [];
  page.setDefaultTimeout(5200);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin.origin) return route.abort();
    if (url.pathname !== '/api/preview' && (url.pathname.startsWith('/api/') || request.method() !== 'GET')) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const at = (query) => page.locator(query).filter({ visible: true }).first();
  const tap = (query) => at(query).tap();
  const action = (name) => tap('[data-act=' + name + ']');
  const visit = async () => {
    await page.goto(origin.href);
    await page.addStyleTag({ content: 'html{font-size:' + font + '% !important}' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(160);
  };
  const shot = async (label) => {
    await page.waitForTimeout(270);
    if (SHOTS)
      await page.screenshot({ path: join(SHOTS, 'short-' + font + '-' + label + '.png'), scale: 'css' });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  async function target(query) {
    const hit = await at(query).evaluate((button) => {
      const rect = button.getBoundingClientRect();
      const y = rect.top + rect.height / 2;
      return {
        x: rect.left + rect.width / 2,
        y,
        covered: [0.18, 0.5, 0.82].some(
          (k) => !button.contains(document.elementFromPoint(rect.left + rect.width * k, y)),
        ),
      };
    });
    assert.equal(hit.covered, false, query + ' covered ' + JSON.stringify(hit));
    return hit;
  }
  const touch = async (query) => {
    const { x, y } = await target(query);
    await page.touchscreen.tap(x, y);
  };
  try {
    await page.setViewportSize({ width: 320, height: 480 });
    await visit();
    await shot('entry');
    for (const choice of ['10평 이하', '11~20평', '21~45평', '46평 이상']) {
      await target('.sizes [data-value="' + choice + '"]');
    }
    await target('[data-act=unknown]');
    await target('.truck');
    await page.setViewportSize(viewport);
    await tap('[data-value="11~20평"]');
    if (font === 100) {
      await tap('[data-tool=compare]');
      await shot('options');
      for (const type of ['포장이사', '반포장이사', '일반이사'])
        await target('.service-compare [data-value=' + type + ']');
      await page.goBack();
      await page.locator('#quoteTools[open]').waitFor({ state: 'hidden' });
    }
    await tap('[data-value=포장이사]');
    await action('addStorage');
    await tap('#dateValue');
    await shot('calendar');
    const month = '.calendar-month',
      toggle = '.day-rates';
    const first = await at(month).innerText();
    const next = '.month-head [data-value="1"]';
    const before = await target(next);
    await touch(toggle);
    await shot('calendar-price');
    assert.equal(await at(toggle).getAttribute('aria-pressed'), 'true');
    const after = await target(next);
    assert(Math.abs(before.x - after.x) <= 1 && Math.abs(before.y - after.y) <= 1);
    await touch(next);
    await page.waitForFunction(
      (initial) => document.querySelector('.calendar-month')?.innerText !== initial,
      first,
    );
    await touch('.month-head [data-value="-1"]');
    await page.waitForFunction(
      (initial) => document.querySelector('.calendar-month')?.innerText === initial,
      first,
    );

    await visit();
    await action('startFresh');
    // At 200% the entry screen scrolls. A tap must still lead to a two-line
    // street field and readable actions rather than clipping the larger glyphs.
    const enlarged = font === 150 ? await page.addStyleTag({ content: 'html{font-size:200% !important}' }) : null;
    await tap('.truck');
    if (enlarged) {
      await shot('address-200');
      const input = at('#chatStreet');
      await input.fill('서울 마포구 예시로');
      const sizes = await input.evaluate((field) => {
        const style = getComputedStyle(field);
        return {
          line: parseFloat(style.lineHeight),
          font: parseFloat(style.fontSize),
          scroll: field.scrollHeight,
          box: field.clientHeight,
        };
      });
      assert(sizes.line >= sizes.font && sizes.scroll <= sizes.box + 1, JSON.stringify(sizes));
      await tap('[aria-label="주소 지우기"]');
      const search = await at('[data-act=openAddressSearch]').boundingBox();
      const later = await at('[data-act=deferOrigin]').boundingBox();
      assert(search.y + search.height <= later.y, 'large text requires separate rows');
      await enlarged.evaluate((style) => style.remove());
    }
    await action('deferOrigin');
    await action('pending');
    await tap('[data-act=vanOption][data-value=vehicle]');
    await shot('items');
    await action('addChatItems');
    await shot('items-panel');
    assert(
      await page
        .locator('.quick-items [data-item-icon]')
        .evaluateAll(
          (buttons) => buttons.length >= 5 && buttons.every((b) => b.scrollWidth <= b.clientWidth + 1),
        ),
    );
    for (const item of ['책상', '세탁기']) {
      await tap('[data-item-icon=' + item + ']');
      await page.getByRole('button', { name: '잘 모르겠어요 · 바로 담기', exact: true }).tap();
    }
    await tap('[data-tool=deleteItem]');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.item-row').count(), 1);
    await shot('deleted');
    assert.deepEqual(errors, []);
    console.log(font + '% short-screen hit areas, month controls, inventory and delete passed');
  } catch (e) {
    await shot('failure');
    throw e;
  } finally {
    await page.close();
  }
}
(async () => {
  const b = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const font of [100, 125, 150]) await walk(b, font);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
