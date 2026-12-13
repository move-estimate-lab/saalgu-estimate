async function monthOnCalendar(page, isoMonth) {
  const panel = page.locator('#quoteTools');
  const [year, month] = isoMonth.split('-');
  await panel.locator('[data-tool=chooseMonth]').click();
  await panel.locator('#monthJump [name=year]').fill(year);
  await panel.locator('#monthJump [name=month]').selectOption(String(Number(month)));
  await panel.locator('#monthJump button[type=submit]').click();
}
async function chooseDate(page, trigger, date) {
  await trigger.click();
  const panel = page.locator('#quoteTools');
  await monthOnCalendar(page, date.slice(0,7));
  await panel.locator('[data-tool=day][data-value="'+date+'"]').click();
  await panel.locator('[data-tool=applyDay]').click();
  await panel.waitFor({state:'hidden'});
}
module.exports = {chooseDate, monthOnCalendar};
