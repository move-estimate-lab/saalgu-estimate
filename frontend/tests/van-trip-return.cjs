const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { addCargo } = require('./add-cargo.cjs');

const pickup = (page) => page.locator('[data-chat-question=pickupTime]');
const ride = (page) => page.locator('[data-chat-question=ride]');

async function deskQuote({ page, act, tap, openCargo, finishCargo }) {
  await tap('.truck');
  await act('deferOrigin');
  await act('pending');
  await tap('[data-act=vanOption][data-value=vehicle]');
  await openCargo();
  await addCargo(page, '책상');
  await finishCargo();
  await act('continueTrip');
  await pickup(page).locator('[data-act=skipTripText]').tap();
  await ride(page).locator('[data-value=no]').tap();
  await page.locator('#reviewPrice').waitFor();
}

async function editTime(page) {
  await page.goBack();
  await ride(page).waitFor();
  await page.goBack();
  await pickup(page).locator('input').fill('오후 1시');
}

async function sendTime(page) {
  await pickup(page).locator('[data-act=sendTripText]').tap();
  await page.locator('[data-chat-question=ride]:visible,#reviewPrice:visible').first().waitFor();
  assert(await page.locator('#reviewPrice').isVisible(), 'already answered ride question asked again');
  const review = await page.locator('.review-answers').innerText();
  assert.match(review, /오후 1시/);
  assert.match(review, /따로 이동/);
  assert.match(review, /책상/);
}

async function anotherTab(page) {
  const tab = await page.context().newPage();
  tab.setDefaultTimeout(5500);
  await tab.goto(process.env.ORIGIN);
  return tab;
}

async function checkOtherTab(session, reload) {
  const { page, shot } = session;
  await deskQuote(session);
  const other = await anotherTab(page);
  await other.getByRole('button', { name: '견적 다시 보기' }).tap();
  await other.locator('#reviewPrice').waitFor();
  const open = () => other.locator('[data-act=newEstimate]:visible').first().tap();
  if (!reload) await open();
  await editTime(page);
  await shot('unsubmitted');
  if (reload) {
    await other.reload();
    await other.locator('#reviewPrice').waitFor();
    await open();
  }
  await other.locator('[data-act=blankEstimate]').tap();
  await other.locator('.truck').first().waitFor();
  await other.close();

  // Keep the typing tab open. Its pagehide would otherwise write again and
  // conceal a stale deletion by the tab that started a new quote.
  const back = await anotherTab(page);
  await back.getByRole('button', { name: '이어서 작성하기' }).tap();
  const input = pickup(back).locator('input');
  assert.equal(await input.inputValue(), '오후 1시');
  if (process.env.SHOTS) {
    const { width, height } = back.viewportSize();
    await back.waitForTimeout(250);
    const file = 'restored-' + (reload ? 'reload-' : 'dialog-') + width + 'x' + height + '.png';
    await back.screenshot({ path: require('node:path').join(process.env.SHOTS, file), scale: 'css' });
  }
  await sendTime(back);
  await back.close();
}

async function verify() {
  await exercise('review-trip', async (session) => {
    await deskQuote(session);
    await editTime(session.page);
    await sendTime(session.page);
    await session.shot('return');
  });
  await exercise('tab-dialog', (session) => checkOtherTab(session, false));
  await exercise('tab-reload', (session) => checkOtherTab(session, true));
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
