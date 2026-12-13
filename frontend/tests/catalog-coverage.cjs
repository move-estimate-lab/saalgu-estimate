// Test the public category picker, search and quick tiles in the hybrid chat.
// catalog-contract.test.ts enumerates the full catalog without DOM shortcuts.
const { exercise } = require('./support/estimate-session.cjs');
const assert = require('node:assert/strict');
const { catalogGroups } = require('@move-estimate-lab/quote-domain');

exercise('catalog-coverage', async ({ page, packing, openCargo, at, tap, shot }) => {
  await packing();
  await openCargo();
  const dialog = page.locator('#choiceSheet');
  const list = dialog.locator('.choice-options');
  const button = name => list.getByRole('button', { name, exact: true });
  const open = async () => {
    await at('#addItem button').tap();
    await dialog.waitFor();
  };
  await open();
  const categories = Object.keys(catalogGroups);
  for (const name of categories) {
    const row = button(name);
    await row.waitFor();
    const id = await row.getAttribute('aria-describedby');
    if (id) {
      const examples = await row.locator('small').innerText();
      for (const example of examples.split(' · ')) assert(Object.hasOwn(catalogGroups[name], example));
    }
    assert(await row.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2));
    }), name + ' category hidden');
  }
  await shot('categories');
  await button('기타').tap();
  await button('여행가방').tap();
  await dialog.waitFor({ state: 'hidden' });
  const bags = page.locator('.item-row').filter({ hasText: '여행가방' });
  assert.equal(await bags.count(), 1);
  await open();
  await dialog.getByRole('searchbox').fill('여행가방');
  await button('여행가방').tap();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await bags.locator('[data-count-index]').inputValue(), '2');

  await open();
  await button('가전').tap();
  await button('건조기').tap();
  await button('4kg').tap();
  await dialog.getByRole('button', { name: '담기', exact: true }).tap();
  await dialog.waitFor({ state: 'hidden' });
  await tap('[data-item-icon=세탁기]');
  await button('드럼세탁기').tap();
  await button('8kg').tap();
  await dialog.getByRole('button', { name: '담기', exact: true }).tap();
  await dialog.waitFor({ state: 'hidden' });
  const washer = page.locator('.item-row').filter({ hasText: '세탁기' });
  const editWasher = washer.getByRole('button', { name: /^세탁기 종류와 규격,/ });
  await editWasher.tap();
  await button('통돌이세탁기').tap();
  await dialog.waitFor({ state: 'hidden' });
  const items = page.locator('.item-row');
  assert.equal(await items.count(), 3);
  assert.match(await editWasher.getAttribute('aria-label'), /통돌이.*8kg/);
  await items.nth(1).getByRole('button', { name: /건조기.*4kg/ }).waitFor();
  await shot('items');
});
