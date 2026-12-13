// Only the local, in-tab demo profile is used. Never request a call or submit.
const assert = require('node:assert/strict');
const { ORIGIN, PW, CHROME, WK } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function check(browser, variant, edited) {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    locale: 'ko-KR',
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.name));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(ORIGIN).origin) return route.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const panel = page.locator('dialog[open][data-sheet=call]');
  const name = panel.getByLabel('이름', { exact: true });
  const phone = panel.getByLabel('휴대폰 번호', { exact: true });
  const phoneValue = async () => (await phone.inputValue()).replace(/\D/g, '');
  const open = async () => {
    await button('나중에 전화받기').tap();
    await name.waitFor();
  };
  const close = async () => {
    await page.goBack();
    await panel.waitFor({ state: 'hidden' });
  };
  try {
    await page.goto(new URL('/', ORIGIN).href);
    if (edited === 'estimate') {
      await button('로그인').tap();
      await button('임시 계정으로 로그인').tap();
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      const action = (key) =>
        page
          .locator('[data-act="' + key + '"]:visible')
          .first()
          .tap();
      await page.locator('.truck').tap();
      await action('deferOrigin');
      await action('pending');
      await page.locator('[data-act=vanOption][data-value=vehicle]').tap();
      await action('cargoDone');
      await action('continueTrip');

      await action('skipTripText');
      await page.locator('[data-chat-question=ride] [data-value=no]').tap();

      await action('contactSection');
      const title = page.locator('.contact-sheet [data-person=name]');
      const number = page.locator('.contact-sheet [data-person=phone]');
      assert((await title.inputValue()).length > 0);
      assert((await number.inputValue()).length > 0);
      await number.fill('01012340000');
      await button('더보기').tap();
      await button('로그아웃').tap();
      await page.locator('#quoteTools[open]').waitFor({ state: 'hidden' });
      for (const reload of [false, true]) {
        if (reload) await page.reload();
        await button('로그인하고 불러오기').waitFor();
        assert.equal(await title.inputValue(), '');
        assert.equal((await number.inputValue()).replace(/\D/g, ''), '01012340000');
      }
      assert.deepEqual(errors, []);
      console.log(variant, edited, 'PASS');
      return;
    }
    await page.locator('.truck').tap();
    await open();
    await name.fill('직접 기입');
    await button('로그인하고 불러오기').tap();
    await button('임시 계정으로 로그인').tap();
    await panel.waitFor();
    assert.equal(await name.inputValue(), '직접 기입');
    const supplied = await phoneValue();
    assert.equal(supplied.length, 11);
    assert(!(await panel.locator('[data-required]').isChecked()));
    const personal = edited === 'custom' ? '01012340000' : '';
    if (edited !== 'untouched') await phone.fill(personal);
    const storedDefault = () =>
      page.evaluate(
        (value) =>
          [sessionStorage, localStorage].some((store) => Object.values(store).some((s) => s.includes(value))),
        supplied,
      );
    await close();
    assert.equal(await storedDefault(), false);
    await open();
    assert.equal(await phoneValue(), edited === 'untouched' ? supplied : personal);
    await close();
    await page.reload();
    await page.getByRole('button', { name: '더보기', exact: true }).waitFor();
    await open();
    assert.equal(await name.inputValue(), '직접 기입');
    assert.equal(await phoneValue(), edited === 'untouched' ? supplied : personal);
    await close();
    await button('더보기').tap();
    await button('로그아웃').tap();
    await page.locator('#quoteTools[open]').waitFor({ state: 'hidden' });
    for (const reload of [false, true]) {
      if (reload) await page.reload();
      await open();
      await button('로그인하고 불러오기').waitFor();
      assert.equal(await name.inputValue(), '직접 기입');
      assert.equal(await phoneValue(), personal, 'logging out must remove only account defaults');
      assert(!(await panel.locator('[data-required]').isChecked()));
      await close();
    }
    assert.deepEqual(errors, []);
    console.log(variant, edited, 'PASS');
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const edited of ['untouched', 'custom', 'cleared', 'estimate']) {
      await check(browser, 'C', edited);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(
    e.name,
    e.stack
      ?.split('\n')
      .filter((line) => line.includes('account-contact-session.cjs'))
      .join('\n'),
  );
  process.exitCode = 1;
});
