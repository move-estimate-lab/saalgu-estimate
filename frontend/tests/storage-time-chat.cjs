const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');
const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');

async function probe(van) {
  return exercise(van ? 'van-times' : 'pack-times', async ({ page, reopen, at, act, tap, press, shot }) => {
    if (van) {
      await tap('.truck');
      await act('deferOrigin');
      await act('pending');
      await tap('[data-act=vanOption][data-value=vehicle]');
      await act('cargoDone');
    } else {
      await tap('[data-value="11~20평"]');
      await tap('[data-value=포장이사]');
    }
    await act('addStorage');
    await act('deferDate');
    await act('pickupLater');
    await at('#storagePeriod').fill('3일');
    await act('sendTripText');
    await at('#pickupTime').waitFor();
    await act('skipTripText');
    const arrival = at('#deliveryTime');
    await arrival.fill('오후 6시 이후');
    await page.reload();
    assert.equal(await arrival.inputValue(), '오후 6시 이후');
    const departureReply = at('[data-chat-reply=pickupTime]');
    assert.match(await departureReply.innerText(), /아직 미정/);
    const editDeparture = () => departureReply.getByRole('button').tap();
    const panel = page.locator('dialog[data-sheet][open]');
    async function checkReturn() {
      await panel.waitFor({ state: 'hidden' });
      if (await page.locator('[data-chat-edit]:focus').count()) await tapCurrentQuestion(page);
      assert.equal(await arrival.inputValue(), '오후 6시 이후');
    }
    await editDeparture();
    await at('#editTripText').fill('취소할 시간');
    await page.goBack();
    await checkReturn();
    assert(!(await departureReply.innerText()).includes('취소'));
    await editDeparture();
    await at('#editTripText').fill('오전 8시');
    await shot('edit');
    await panel.locator('[data-act=sendTripText]').tap();
    await checkReturn();
    assert((await departureReply.innerText()).includes('오전 8시'));
    await shot('both');
    await page.goBack();
    assert.equal(await at('#pickupTime').inputValue(), '오전 8시');
    await page.goForward();
    assert.equal(await arrival.inputValue(), '오후 6시 이후');
    await act('sendTripText');
    if (van) await tap('[data-act=answerRide][data-value=no]');
    else {
      await act('deferOrigin');
      await act('pending');
      await act('finishPackingInventory');
    }
    const review = at('.review-answers');
    const checkReview = async (root) => {
      assert.match(await root.locator('[data-act=revisedate]').innerText(), /오전 8시/);
      assert.match(await root.locator('[data-act=storagePlan]').innerText(), /오후 6시 이후/);
      assert.doesNotMatch(await root.innerText(), /취소할 시간/);
    };
    await checkReview(review);
    await shot('review');
    await review.getByRole('button', { name: /이 기기에 저장/ }).tap();
    await review.getByRole('button', { name: /저장함/ }).waitFor();
    const tab = await reopen();
    await tab.getByRole('button', { name: /견적 다시 보기/ }).tap();
    await checkReview(tab.locator('.review-answers'));
    await shot('revisit');
  });
}
probe(false)
  .then(() => probe(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
