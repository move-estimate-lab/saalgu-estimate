// Keyboard-sized viewports cover the DOM regression. Test real IME behavior
// separately on a device. Never submit the example contact.
const assert = require('node:assert/strict');
const { settledPosition } = require('./support/settled-position.cjs');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert.equal(process.env.REVIEW_ONLY, '1');
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function contact(browser, height, callback) {
  const viewport = { width: 320, height };
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const blocked = [];
  page.setDefaultTimeout(6000);
  await page.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/api/preview' || (request.method() === 'GET' && !url.pathname.startsWith('/api/')))
      return route.continue();
    blocked.push(url.pathname);
    return route.abort();
  });
  const tap = (selector) => page.locator(selector).filter({ visible: true }).first().tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const form = page.locator(callback ? 'dialog[data-sheet=call][open]' : '.contact-sheet');
  const name = form.locator('[data-person=name]');
  const phone = form.locator('[data-person=phone]');
  const size = (height) => page.setViewportSize({ width: viewport.width, height });

  async function check(active) {
    await settledPosition(phone);
    // Avoid locator actions that scroll a cropped control back onto the screen.
    const result = await form.evaluate((root, active) => {
      const dialog = root.matches('dialog');
      const head = dialog ? root.querySelector('.panel-head') : document.querySelector('.question-progress');
      const foot = dialog ? root.querySelector('.panel-footer') : document.querySelector('.quote-dock:not(.flow-dock)');
      const top = Math.max(0, head.getBoundingClientRect().bottom);
      const bottom = Math.min(innerHeight, foot?.getBoundingClientRect().top ?? innerHeight);
      const fields = active ? ['[data-person=' + active + ']'] : [
        '.contact-head h3', '.contact-head button', '[data-person=name]', '[data-person=phone]',
        '.contact-conditions > summary, .callback-review-link', '.required-head',
      ];
      const hidden = fields.filter((selector) => {
        const field = root.querySelector(selector);
        if (!field || (active && field !== document.activeElement)) return true;
        const rect = field.getBoundingClientRect();
        const point = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return rect.top < top - 0.5 || rect.bottom > bottom + 0.5 || !field.contains(point);
      });
      if (!active) {
        const selector = dialog ? 'button' : '.dock-step button';
        const action = Array.from(foot.querySelectorAll(selector)).find((button) => button.offsetHeight);
        const rect = action?.getBoundingClientRect();
        if (!rect || rect.bottom > innerHeight + 0.5 ||
          !action.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))) {
          hidden.push('next action');
        }
      }
      return { hidden, heading: root.querySelector('.contact-head').getBoundingClientRect().top };
    }, active);
    assert.deepEqual(result.hidden, [], (callback ? 'callback ' : 'review ') + height + ' ' + (active || 'full'));
    return result.heading;
  }

  try {
    await page.goto(ORIGIN);
    await tap('.truck');
    await act('deferOrigin');
    await act('pending');
    await tap('[data-act=vanOption][data-value=vehicle]');
    await act('cargoDone');
    await act('continueTrip');
    await act('skipTripText');
    await tap('[data-act=answerRide][data-value=no]');
    await settledPosition(page.locator('.review-answers'));
    await act(callback ? 'call' : 'contactSection');
    await name.waitFor();
    const initial = await check();
    await name.fill('예시');
    await name.press('Enter');
    await phone.fill('01000000000');
    assert(Math.abs(await check() - initial) <= 1);
    assert.match(await form.locator('.contact-conditions > summary, .callback-review-link').innerText(), /짐과 주소/);
    for (const blur of [false, true]) {
      await name.tap();
      await size(224);
      await check('name');
      await name.press('Enter');
      await check('phone');
      if (blur) await phone.press('Enter');
      await size(height);
      const restored = await check();
      assert(Math.abs(restored - initial) <= 1,
        JSON.stringify({ callback, height, blur, initial, restored }));
    }
    assert.equal(await name.inputValue(), '예시');
    assert.equal((await phone.inputValue()).replace(/\D/g, ''), '01000000000');
    assert.deepEqual(blocked, []);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const height of [416, 480, 568]) await Promise.all([false, true].map((callback) => contact(browser, height, callback)));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
