async function openManualFloor(page) {
  await page.locator('.unit-entry input:visible,#floorValue:visible').first().waitFor();
  if (await page.locator('#floorValue').isVisible()) return;
  await page.getByRole('button', {name:'다음',exact:true}).click();
  await page.locator('#floorValue').waitFor();
}
module.exports = {openManualFloor};
