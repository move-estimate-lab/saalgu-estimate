const { exercise } = require('./support/estimate-session.cjs');
const assert = require('node:assert/strict');

// Both people and equipment can be undecided. The checklist must open a real
// count control even though no per-stop question was needed in the conversation.
exercise('van-count', async ({ page, press, act, tap, reopen, shot }) => {
  const question = (id) => page.locator('[data-chat-question="' + id + '"]');
  await tap('.truck');
  for (const [i, street] of ['가상로 11', '새가상로 22'].entries()) {
    await page.locator('#chatStreet').fill(street);
    await act('sendChatStreet');
    await question('unit' + i)
      .locator('[data-unit-address]')
      .fill('302호');
    await act('continueVanAddress');
  }
  await tap('[data-act=vanOption][data-value=together]');
  for (const index of [0, 1]) {
    await act('showCarry');
    await act('unsureTransport');
    await question('note' + index).waitFor();
    await act('skipStopNote');
  }
  await question('cargo').getByRole('button', { name: '나중에 정할게요' }).tap();
  await question('schedule').waitFor();
  await tap('[data-act=deferDate]:visible,[data-act=continueTrip]');
  await question('pickupTime').locator('[data-act=skipTripText]').tap();
  await question('ride').locator('[data-value=no]').tap();
  await page.locator('.review-answers').waitFor();
  const tasks = page.locator('#reviewQuestions');
  await tasks.locator('summary').tap();
  const helper = (root, place) =>
    root.getByRole('button', { name: place + '에서 함께 짐을 들 사람 수정', exact: true });
  await helper(tasks, '출발지').tap();
  const panel = page.locator('dialog[open]');
  await panel.waitFor();
  await shot('choices');
  await panel.getByRole('button', { name: '1명', exact: true }).tap();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await helper(tasks, '출발지').count(), 0);
  assert.equal(await helper(tasks, '도착지').count(), 1);
  await press('이 기기에 저장');
  await page.locator('[data-tool=savedLibrary]:visible').first().waitFor();
  const tab = await reopen();
  await press('견적 다시 보기');
  const remaining = tab.locator('#reviewQuestions');
  await remaining.locator('summary').tap();
  await helper(remaining, '도착지').waitFor();
  assert.equal(await helper(remaining, '출발지').count(), 0);
  assert.match(await tab.locator('.review-answers').innerText(), /1명/);
  await shot('reopened');
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
