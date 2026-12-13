const { addCargo } = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function reachEnd(list, id) {
  await list.evaluate((element) => {
    element.firstElementChild.focus({ preventScroll: true });
  });
  const result = await list.evaluate(async (element, key) => {
    const first = element.firstElementChild;
    const initial = element.children.length;
    const height = element.getBoundingClientRect().height;
    let previous,
      retained = true;
    do {
      previous = element.children.length;
      element.scrollTop = element.scrollHeight;
      const top = element.scrollTop;
      await new Promise((resolve) => setTimeout(resolve, 70));
      retained &&= Math.abs(element.scrollTop - top) <= 1;
    } while (element.children.length > previous);
    const ids = [...element.children].map((button) => button.dataset[key]);
    return {
      initial,
      ids,
      retained,
      focus: first === document.activeElement,
      stable: Math.abs(height - element.getBoundingClientRect().height) < 1,
    };
  }, id);
  assert(result.ids.length > result.initial);
  assert.equal(result.ids.length, new Set(result.ids).size);
  assert(result.retained && result.focus && result.stable, JSON.stringify(result));
  return result.ids;
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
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
    const picker = page.locator('#choiceSheet');
    await page.locator('#addItem').getByRole('button').tap();
    await picker.getByRole('button', { name: '가전', exact: true }).tap();
    const results = picker.locator('.choice-options');
    const names = await reachEnd(results, 'index');
    const input = picker.getByRole('searchbox');
    await input.fill('가습기');
    assert.equal(await results.locator('button').count(), 1);
    assert.equal(await results.evaluate((el) => el.scrollTop), 0);
    await input.fill('');
    await results.locator('button').first().focus();
    await page.keyboard.press('End');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.index), names.at(-1));
    await input.fill('테스트에없는품목');
    await picker.getByRole('button', { name: '‘테스트에없는품목’ 담기' }).tap();
    await picker.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('[data-item-description]').inputValue(), '테스트에없는품목');
    for (let i = 0; i < 2; i++) {
      await page.locator('#addItem').getByRole('button').tap();
      await picker.getByRole('searchbox').fill('강아지집');
      await picker.getByRole('button', { name: '강아지집', exact: true }).tap();
      await picker.waitFor({ state: 'hidden' });
    }
    assert.equal(await page.getByLabel('강아지집 수량', { exact: true }).inputValue(), '2');
    await addCargo(page, '세탁기');
    await page.getByRole('button', { name: /^세탁기 종류와 규격,/ }).tap();
    const sheet = page.locator('#choiceSheet');
    await sheet.getByRole('button', { name: '드럼세탁기', exact: true }).tap();
    const options = sheet.locator('.choice-options');
    const indices = await reachEnd(options, 'stepOption');
    const lastSize = await options.locator('button').last().innerText();
    await options.locator('button').last().tap();
    await sheet.getByRole('button', { name: '적용', exact: true }).tap();
    await sheet.waitFor({ state: 'hidden' });
    assert.equal(
      await page.locator('[data-appliance-index]').first().inputValue(),
      '드럼세탁기(' + lastSize + ')',
    );
    assert.equal(
      await page
        .locator('#quoteTools')
        .getByRole('button', { name: /더 보기/ })
        .count(),
      0,
    );
    const field = page.getByRole('button', { name: /^세탁기 종류와 규격,/ });
    await field.tap();
    await sheet.getByRole('button', { name: '규격 변경', exact: true }).tap();
    const active = options.locator('button[aria-current=true]');
    await active.waitFor();
    assert.equal(await active.innerText(), lastSize);
    assert(
      await active.evaluate((node) => {
        const row = node.getBoundingClientRect(),
          box = node.parentElement.getBoundingClientRect();
        return (
          node === document.activeElement &&
          row.top >= box.top - 1 &&
          row.bottom <= box.bottom + 1 &&
          node.contains(document.elementFromPoint(row.left + row.width / 2, row.top + row.height / 2))
        );
      }),
      'A reopened size field must reveal the selected value',
    );
    await sheet.getByRole('button', { name: '잘 모르겠어요', exact: true }).tap();
    await sheet.getByRole('button', { name: '적용', exact: true }).tap();
    await sheet.waitFor({ state: 'hidden' });
    await field.tap();
    await sheet.getByRole('heading', { name: /드럼세탁기 규격/ }).waitFor();
    assert(
      await options.getByRole('button', { name: '10kg', exact: true }).isVisible(),
      'focusing an early option must not truncate later sizes',
    );
    assert(await options.evaluate((list) => list.scrollHeight > list.clientHeight));
    await sheet.getByRole('button', { name: '이전 단계' }).tap();
    await sheet.getByRole('heading', { name: /세탁기 종류/ }).waitFor();
    assert.equal(await active.innerText(), '드럼세탁기');
    await page.goBack();
    await sheet.waitFor({ state: 'hidden' });
    assert.match(await field.innerText(), /드럼.*미정/);
    console.log(
      names.length,
      'families and',
      indices.length,
      'type/size choices. Selected end row visible and direct size editor back passed.',
    );
  } finally {
    await browser.close();
  }
})();
