const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;

async function check(browser, width, height, reducedMotion) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    reducedMotion,
  });
  p.setDefaultTimeout(5000);
  await p.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(ORIGIN + '/')
      ? r.continue()
      : r.abort(),
  );
  await p.goto(ORIGIN);
  const el = (q) => p.locator(q + ':visible').first();
  const tap = (q) => el(q).tap();
  const body = el('.sheet-body');
  const offset = () => body.evaluate((e) => e.scrollTop);
  const settle = () => p.waitForTimeout(reducedMotion === 'reduce' ? 100 : 450);
  const visible = async (q) =>
    assert(
      await el(q).evaluate((e) => {
        const b = e.closest('.sheet-body').getBoundingClientRect(),
          r = e.getBoundingClientRect();
        return r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
      }),
      width + ' ' + q,
    );
  await tap('.truck');
  await tap('header [data-act=call]');
  await p.locator('dialog.callback[open]:not([data-transition])').waitFor();
  await body.evaluate((e) => (e.scrollTop = e.scrollHeight));
  const before = await offset();
  const footer = await el('.panel-footer').boundingBox();
  const summary = '.call-options>summary';
  if (reducedMotion === 'reduce') await el(summary).press('Enter');
  else await tap(summary);
  await settle();
  assert((await offset()) >= before, 'reveal should only scroll down when content needs room');
  await visible(summary);
  await visible('.verify>summary');
  await visible('.optional>summary');
  assert.deepEqual(await el('.panel-footer').boundingBox(), footer);
  assert.equal(await p.locator('[data-consent=marketing]').isChecked(), false);
  await tap('.verify>summary');
  await settle();
  await visible('.verify>summary');
  await visible('[data-method=sms]');
  await tap('.verify>summary');
  await tap('.optional>summary');
  await settle();
  await visible('.optional>summary');
  await visible('[data-consent=marketing]');
  await tap('.optional>summary');
  await tap(summary);
  await tap('[data-act=terms]');
  await settle();
  await visible('[data-consent=contact]');
  await visible('[data-consent=partner]');
  if (height > 700) {
    await body.evaluate((e) => (e.scrollTop = 0));
    await tap('dialog.callback .requests>summary');
    await settle();
    await visible('dialog.callback .requests>summary');
    await visible('dialog.callback .requests [data-request]');
  }
  await p.close();
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    await Promise.all(
      ['reduce', 'no-preference'].flatMap((motion) =>
        [
          [320, 390],
          [360, 740],
          [390, 844],
          [430, 932],
        ].map(([w, h]) => check(browser, w, h, motion)),
      ),
    );
  } finally {
    await browser.close();
  }
})();
