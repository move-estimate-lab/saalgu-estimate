const {deferFloorAndCarry} = require('./carry-steps.cjs');
// Auth at entry or contact only. All customer records here belong to a disposable local API.
const assert = require('node:assert/strict');
const { openManualFloor } = require('./manual-floor.cjs');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const mode of ['logout', 'home-login', 'guest', 'call-login', 'final-login']) {
      const page = await browser.newPage({
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('**/*', (route) =>
        new URL(route.request().url()).origin === ORIGIN ? route.continue() : route.abort(),
      );
      const action = (k) =>
        page
          .locator('[data-act="' + k + '"]:visible')
          .first()
          .tap();
      const sheet = page.locator('dialog[open]');
      async function login() {
        await action('accountContact');
        await sheet.getByRole('button', { name: '임시 계정으로 로그인' }).tap();
        await page.locator('dialog[open][data-sheet=accountContact]').waitFor({ state: 'hidden' });
      }
      await page.goto(ORIGIN);
      await page.getByRole('button', { name: '로그인', exact: true }).waitFor();
      if (mode === 'logout') {
        const logout = page.getByRole('button', { name: '로그아웃', exact: true });
        await login();
        await logout.tap();
        await page.getByRole('button', { name: '로그인', exact: true }).waitFor();
        await page.reload();
        await page.getByRole('button', { name: '로그인', exact: true }).waitFor();
        assert.equal(await page.evaluate(() => sessionStorage.getItem('saalgu.demoAccount')), null);
        await login();
        await page.locator('.truck').tap();
        await page.getByRole('button', { name: '더보기', exact: true }).tap();
        await logout.tap();
        await page.locator('#quoteTools[open]').waitFor({ state: 'hidden' });
        await page.locator('.address-search-trigger').waitFor();
        await page.reload();
        await action('call');
        await sheet.getByRole('button', { name: '로그인하고 불러오기' }).waitFor();
        assert.equal(await sheet.locator('[data-person=phone]').inputValue(), '');
        assert.equal(await page.evaluate(() => sessionStorage.getItem('saalgu.demoAccount')), null);
        assert.deepEqual(errors, []);
        await page.close();
        console.log('home and mid-estimate logout passed');
        continue;
      }
      if (mode === 'home-login') {
        await action('accountContact');
        assert.equal(await sheet.getByRole('button', { name: '로그인 없이 계속' }).count(), 0);
        await sheet.locator('.sheet-close').tap();
        await sheet.waitFor({ state: 'hidden' });
        assert.equal(await page.evaluate(() => sessionStorage.getItem('saalgu.demoAccount')), null);
        await login();
        await page.locator('.sizes button').first().waitFor();
        await page.getByRole('button', { name: '로그인', exact: true }).waitFor({ state: 'detached' });
        await page.getByText('연락처 없이 예상 비용을 볼 수 있어요.').waitFor();
        await page.reload();
        await page.locator('.sizes button').first().waitFor();
        await page.getByRole('button', { name: '로그인', exact: true }).waitFor({ state: 'detached' });
        await page.getByText('연락처 없이 예상 비용을 볼 수 있어요.').waitFor();
      }
      const van = mode === 'call-login';
      await page.locator(van ? '.truck' : '[data-key=size][data-value="11~20평"]').tap();
      assert.equal(await page.locator('[data-act=accountContact]:visible').count(), 0);
      assert.equal(await page.locator('dialog[open]').count(), 0);
      assert.equal(await page.locator('.saved-addresses').count(), 0);
      if (van) {
        await page.locator('.address-entry').waitFor();
        await action('call');
        const accountAction = sheet.locator('[data-act=accountContact]');
        const firstField = sheet.locator('label').filter({ has: page.locator('[data-person=name]') });
        const buttonBox = await accountAction.boundingBox();
        const fieldBox = await firstField.boundingBox();
        assert(
          buttonBox.y + buttonBox.height <= fieldBox.y + 1,
          'login action must not split the two contact fields',
        );
        await sheet.locator('[data-person=name]').fill('직접 입력');
        await login();
        await page.locator('dialog[open][data-sheet=call]').waitFor();
        assert.equal(await sheet.locator('[data-person=name]').inputValue(), '직접 입력');
        assert.equal(
          (await sheet.locator('[data-person=phone]').inputValue()).replace(/-/g, ''),
          '01000000000',
        );
        assert.equal(await sheet.locator('[data-required]').isChecked(), false);
        await sheet.locator('[data-person=phone]').fill('');
        await page.goBack();
        await sheet.waitFor({state: 'hidden'});
        await action('call');
        assert.equal(await sheet.locator('[data-person=phone]').inputValue(), '');
        assert.equal(await sheet.locator('[data-person=name]').inputValue(), '직접 입력');
        const state = await page.evaluate(() => JSON.parse(sessionStorage.getItem('progressDraft')));
        assert(!state.d.phone);
      } else {
        await page.locator('[data-value="포장이사"]:visible').first().tap();
        await action('deferDate');
        await action('manualAddress');
        await sheet.locator('#manual').fill('서울 마포구');
        await action('useManual');
        await openManualFloor(page);
        await deferFloorAndCarry(page);
        await action('pending');
        await action('contactSection');
        const final = page.locator('.contact-sheet');
        await final.waitFor();
        if (mode === 'final-login') await login();
        if (mode === 'guest') {
          assert.equal(await final.locator('[data-person=name]').inputValue(), '');
          await final.locator('[data-person=name]').fill('직접 입력');
          await final.locator('[data-person=phone]').fill('01011112222');
          assert.equal(await page.evaluate(() => sessionStorage.getItem('saalgu.demoAccount')), null);
        } else {
          assert.equal(await final.getByText('계정 연락처를 사용할까요?').count(), 0);
          assert.equal(await final.locator('[data-person=name]').inputValue(), '살구 고객');
          assert.equal(
            (await final.locator('[data-person=phone]').inputValue()).replace(/-/g, ''),
            '01000000000',
          );
        }
        assert.equal(await final.locator('[data-required]').isChecked(), false);
        if (mode === 'home-login') await final.locator('[data-person=phone]').fill('01011112222');
        await final.locator('[data-required]').check();
        await action('next');
        await page.locator('.receipt-id span').waitFor();
        if (mode === 'home-login') {
          const receipt = page.locator('.receipt-contact');
          await receipt.locator('summary').tap();
          assert.equal((await receipt.locator('input').inputValue()).replace(/-/g, ''), '01011112222');
          await receipt.locator('input').fill('01000000000');
          assert.match(await receipt.locator('[data-saved-phone]').innerText(), /1111-2222/);
          await receipt.locator('[data-act=correctPhone]').tap();
          await receipt.locator('[data-saved-phone]').filter({ hasText: '0000-0000' }).waitFor();
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log(mode + ' passed');
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
