async function openCargo(page) {
  await page.locator('[data-chat-question=cargo] [data-act=addChatItems]').click();
  await page.locator('#quoteTools[open] .inventory-main').waitFor();
}
async function finishCargo(page) {
  await page.locator('#quoteTools[open] [data-tool=confirmItems]').click();
  await page.locator('#quoteTools').waitFor({ state: 'hidden' });
}
async function addCargo(page, name) {
  const card = page.locator('[data-item-icon="' + name + '"]:visible').first();
  await card.click();
  const sheet = page.locator('#choiceSheet');
  if (!await sheet.isVisible()) return;
  await confirmCargo(sheet);
}
async function addFromList(page,name) {
  await page.locator('#addItem').getByRole('button').click();
  const sheet = page.locator('#choiceSheet');
  const title = await sheet.locator('#choiceTitle').textContent();
  await sheet.getByRole('searchbox').fill(name);
  await sheet.getByRole('button',{name,exact:true}).click();
  if (await sheet.locator('#choiceTitle').textContent() === title) await sheet.waitFor({state:'hidden'});
  else if (await sheet.isVisible()) await confirmCargo(sheet);
}
async function confirmCargo(sheet) {
  const quick = sheet.getByRole('button', {name:'잘 모르겠어요 · 바로 담기', exact:true});
  if (await quick.isVisible()) {
    await quick.click();
    return sheet.waitFor({state:'hidden'});
  }
  const confirm = sheet.getByRole('button', {name:'담기', exact:true});
  const unknown = sheet.getByRole('button', {name:'잘 모르겠어요', exact:true});
  for (let step = 0; step < 2; step++) {
    if (await confirm.isVisible() && await confirm.isEnabled()) break;
    await unknown.click();
  }
  await confirm.click();
  await sheet.waitFor({state:'hidden'});
}
module.exports = {addCargo,addFromList,openCargo,finishCargo};
