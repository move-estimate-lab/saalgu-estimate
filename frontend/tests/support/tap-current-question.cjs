const assert = require('node:assert/strict');

// Playwright's locator.tap() scrolls an element into the padded document
// before dispatching. A user taps the sticky control at its visible position.
async function tapCurrentQuestion(page) {
  const jump = page.locator('[data-chat-history]');
  await jump.waitFor();
  const point = await jump.evaluate((button) => {
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    return { x, y, exposed: button.contains(document.elementFromPoint(x, y)) };
  });
  assert(point.exposed, '대화 복귀 버튼이 화면에 가려짐');
  await page.touchscreen.tap(point.x, point.y);
  await jump.waitFor({ state: 'hidden' });
}
module.exports = { tapCurrentQuestion };
