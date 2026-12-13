async function continueCarryDetails(page) {
  if (await page.locator('[data-act=answerStopChoice]').count())
    await page.locator('[data-act=answerStopChoice][data-value=미정]').click();
  if (await page.locator('[data-act=skipStopNote]').count()) {
    await page.locator('[data-act=skipStopNote]').click();
    return;
  }
  if (await page.locator('#finish').isVisible())
    await page.locator('.dock-step :is([data-act=next],[data-act=confirm])').click();
}

async function deferFloorAndCarry(page) {
  await page.getByRole('button', {name:'층수는 아직 미정이에요'}).click();
  await page.locator('.carry[data-act=unsureTransport]').click();
  await continueCarryDetails(page);
}

module.exports = {continueCarryDetails, deferFloorAndCarry};
