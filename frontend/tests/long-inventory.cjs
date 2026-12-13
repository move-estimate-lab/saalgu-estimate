// Run against a local preview only. A physical tap avoids Playwright scrolling a sticky target into the centre.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { PW, CHROME, WK, ORIGIN, SHOTS } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function check(browser, panel) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 480 },
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
  });
  const errors = [];
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== ORIGIN || (pathname.startsWith('/api/') && pathname !== '/api/preview'))
      return route.abort();
    return route.continue();
  });
  const name = panel ? 'menu' : 'answer';
  const root = p.locator('#quoteTools .inventory-main');
  const price = p.locator('.inventory-total p b');
  const jump = root.locator('[data-inventory-jump]');
  const sheet = p.locator('#choiceSheet');
  const shot = async (label) => {
    if (SHOTS) await p.screenshot({ path: join(SHOTS, 'long-' + name + '-' + label + '.png'), scale: 'css' });
  };
  async function touch(control) {
    const box = await control.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= 481, 'control is outside the screen');
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  }
  const position = () =>
    root.evaluate((editor) => {
      const bar = editor.querySelector('.inventory-heading');
      const footer = editor.querySelector('.inventory-total') || document.querySelector('.quote-dock');
      return [
        scrollY,
        editor.querySelector('.inventory-scroll').scrollTop,
        bar.getBoundingClientRect().top,
        footer.getBoundingClientRect().top,
      ];
    });
  async function add(label) {
    const before = await position();
    await touch(root.locator('.add-item button'));
    await sheet.getByRole('searchbox').fill(label);
    const custom = sheet.locator('[data-custom-name]');
    if (await custom.count()) await custom.first().tap();
    else await sheet.getByRole('button', { name: label, exact: true }).tap();
    await sheet.waitFor({ state: 'hidden' });
    await root.locator('.inventory-heading').waitFor();
    const after = await position();
    assert(
      after.every((v, i) => Math.abs(v - before[i]) <= 1),
      label + ' moved the list or dock ' + before + ' / ' + after,
    );
  }
  async function locateAdded(index) {
    await touch(jump);
    const input = root.locator('[data-count-index="' + index + '"]');
    await jump.waitFor({ state: 'hidden' });
    assert(
      await input.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          el.closest('.item-row') === document.activeElement &&
          el === document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        );
      }),
      'the focused quantity must be clear of both the pinned toolbar and dock',
    );
  }
  try {
    await p.goto(ORIGIN);
    for (const selector of [
      '[data-value="11~20평"]',
      '[data-value=포장이사]',
      '[data-act=deferDate]',
      '[data-act=deferOrigin]',
      '[data-act=pending]',
    ])
      await p
        .locator(selector + ':visible')
        .first()
        .tap();
    if (panel) {
      await p.locator('header [data-tool=more]').tap();
      await p.locator('#quoteTools [data-tool=inventory]').tap();
    } else await p.getByRole('button', { name: '짐 추가', exact: true }).tap();
    await root.waitFor();
    await price.waitFor();
    await p.waitForTimeout(350);
    for (let i = 0; i < 7; i++) await add('맞춤 가구 ' + i);
    await add('강아지집');
    await p.waitForTimeout(400);
    const amount = await price.innerText();
    await add('강아지집');
    await p.waitForTimeout(400);
    assert.equal(await price.innerText(), amount);
    assert.match(amount, /만 원/);
    assert.match(await jump.innerText(), /강아지집[\s\S]*2개/);
    await shot('offscreen');
    await locateAdded(7);
    await p.waitForTimeout(600);
    await shot('focused');
    for (let i = 0; i < 4; i++) await add('상자 모음 ' + i);
    await locateAdded(11);
    await p.waitForTimeout(600);
    await add('강아지집');
    assert.match(await jump.innerText(), /강아지집[\s\S]*3개/);
    await shot('above');
    await locateAdded(7);
    assert.equal(await root.locator('[data-count-index="7"]').inputValue(), '3');
    // Reverse navigation crosses the pinned picker, including inputs and buttons.
    await p.waitForTimeout(500);
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press('Shift+Tab');
      await p.waitForFunction(
        () => {
          const field = document.activeElement;
          if (!field.closest('.item-row')) return false;
          const r = field.getBoundingClientRect();
          return field.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        },
        undefined,
        { timeout: 1500 },
      );
    }
    await shot('keyboard');
    assert.deepEqual(errors, []);
    console.log(name, amount, 'offscreen append, merge, pinned picker, focus and scroll passed');
  } catch (error) {
    await shot('failure');
    throw error;
  } finally {
    await p.close();
  }
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const panel of [false, true]) await check(browser, panel);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
