async function deferTripDetails(page, chat = true) {
  if (!chat) return page.getByRole('button', {name:'견적 확인하기', exact:true}).tap();
  await page.locator('[data-chat-question=pickupTime] [data-act=skipTripText]').tap();
  await page.locator('[data-chat-question=ride] [data-value=no]').tap();
}

module.exports = {deferTripDetails};
