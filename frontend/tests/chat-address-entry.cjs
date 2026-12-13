// The postcode widget is isolated here so Back, clearing and reuse work offline too.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { installTestPostcode } = require('./kakao-address.cjs');
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function verify(browser, van) {
  const viewport = van ? { width: 390, height: 800 } : { width: 320, height: 480 };
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const errors = [];
  const previewRequests = [];
  page.on('request', (req) => {
    if (new URL(req.url()).pathname === '/api/preview') previewRequests.push(req.postData() || '');
  });
  const price = page.locator('.quote-dock .dock-open');
  const expectBasis = async (label) => {
    if (!van) {
      assert.match(await price.innerText(), label);
      assert.match(await price.getAttribute('aria-label'), label);
    }
  };
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const current = page.locator('[data-chat-question]');
  const field = current.getByRole('textbox', { name: '주소', exact: true });
  const unit = current.locator('[data-unit-address]');
  const action = (name) => current.locator('[data-act=' + name + ']').tap();
  const button = (name) => current.getByRole('button', { name, exact: true });
  const capture = async (name) => {
    if (SHOTS)
      await page.screenshot({
        path: join(SHOTS, (van ? 'van' : 'pack') + '-street-' + name + '.png'),
        scale: 'css',
      });
  };
  const checkEntry = async (value) => {
    await field.waitFor();
    assert.equal(await field.inputValue(), value);
    assert.equal(await current.getByRole('button', { name: /기존 주소 사용/ }).count(), 0);
    // Read one rendered frame. History restoration can scroll between Playwright calls.
    const [search, later, box] = await current.evaluate((turn) =>
      ['.address-search-trigger', '.pending-link', '#chatStreet'].map((selector) =>
        turn.querySelector(selector).getBoundingClientRect().toJSON(),
      ),
    );
    assert(search && later && Math.abs(search.y - later.y) <= 1);
    assert(box.y + box.height <= search.y && search.x + search.width <= later.x);
    assert(search.height >= 44 && later.height >= 44 && later.y + later.height <= viewport.height);
    for (const target of [field, button('주소 검색'), button('나중에 입력할게요')]) {
      assert(
        await target.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(b.x + b.width / 2, b.bottom - 3));
        }),
        'entry covered',
      );
    }
  };
  try {
    await page.goto(ORIGIN + '/?view=chat');
    if (van) await current.locator('.truck').tap();
    else {
      await current.locator('[data-value="11~20평"]').tap();
      await current.locator('[data-value=포장이사]').tap();
      await action('deferDate');
    }
    await checkEntry('');
    const uninstall = await installTestPostcode(page);
    const provider = page.frameLocator('#inlineSearch');
    const query = provider.getByRole('textbox');
    const close = page.getByRole('button', { name: '주소 검색 닫기' });
    async function lookup(expected) {
      await button('주소 검색').tap();
      await query.waitFor();
      assert.equal(await query.inputValue(), expected);
    }
    await field.fill('살구');
    await lookup('살구');
    await query.fill('살구대로');
    await close.tap();
    assert.equal(await field.inputValue(), '살구');
    await lookup('살구대로');
    await page.goBack();
    await field.clear();
    await lookup('');
    await close.tap();
    await field.fill('살구동');
    await lookup('살구동');
    await provider.getByRole('button', { name: '살구아파트' }).tap();
    await uninstall();
    await unit.fill('201호');
    await page.goBack();
    await checkEntry('살구아파트');
    await expectBasis(/기존 출발지 기준/);
    await button('주소 보내기').tap();
    await unit.waitFor();
    assert.equal(await unit.inputValue(), '201호');
    if (van) await action('continueVanAddress');
    else {
      await unit.press('Enter');
      await action('showCarry');
      await action('liftRide');
      await action('skipStopNote');
    }
    await checkEntry('');
    await capture('first');
    // A smaller visual area models the space above an on-screen keyboard.
    await field.tap();
    await page.setViewportSize({ width: viewport.width, height: van ? 456 : 300 });
    await page.waitForFunction(() => {
      const end = document.querySelector('.address-actions').getBoundingClientRect().bottom;
      const dock = document.querySelector('.quote-dock').getBoundingClientRect();
      return end <= dock.top && document.activeElement?.id === 'chatStreet';
    });
    await page.waitForTimeout(200);
    await checkEntry('');
    const before = await button('주소 보내기').boundingBox();
    await page.keyboard.insertText('서울특별시 강남구\n테헤란로 152');
    assert.equal(await field.inputValue(), '서울특별시 강남구 테헤란로 152');
    assert(
      await field.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1,
      ),
      'the street number should fit even on a narrow phone',
    );
    assert.deepEqual(await button('주소 보내기').boundingBox(), before);
    await capture('long');
    await button('주소 지우기').tap();
    assert(await field.evaluate((el) => el === document.activeElement));
    await checkEntry('');
    await page.setViewportSize(viewport);
    await field.fill('강남');
    await field.press('Enter');
    await unit.waitFor();
    await page.goBack();
    await page.waitForFunction(() => document.activeElement?.id === 'chatStreet');
    await checkEntry('강남');
    await expectBasis(/기존 도착지 기준/);
    await capture('back');
    await button('주소 지우기').tap();
    await checkEntry('');
    await expectBasis(/기존 도착지 기준/);
    await page.reload();
    await checkEntry('');
    await expectBasis(/기존 도착지 기준/);
    await capture('cleared');
    await field.fill('미전송 도착지 123');
    await expectBasis(/기존 도착지 기준/);
    await button('주소 지우기').tap();
    await button('나중에 입력할게요').tap();
    if (van) {
      const route = page.getByRole('region', { name: '이동 경로' });
      await route.waitFor();
      assert.match(await route.innerText(), /살구아파트\s*201호/);
      assert.match(await route.innerText(), /주소 미정/);
      assert.doesNotMatch(await route.innerText(), /강남/);
      const edit = route.getByRole('button', { name: '도착지 주소 수정' });
      const sheet = page.locator('dialog[data-estimate-sheet][open]');
      await edit.tap();
      await sheet.getByRole('button', { name: '기존 주소 사용' }).tap();
      assert.equal(await sheet.locator('[name=street]').inputValue(), '강남');
      await page.goBack();
      await sheet.waitFor({ state: 'hidden' });
      assert.match(await route.innerText(), /주소 미정/);
      await edit.tap();
      await sheet.getByRole('button', { name: '기존 주소 사용' }).tap();
      await sheet.getByRole('button', { name: '주소 저장' }).tap();
      await sheet.waitFor({ state: 'hidden' });
      assert.match(await route.innerText(), /강남/);
      assert.match(await route.innerText(), /살구아파트\s*201호/);
    } else {
      await page.locator('[data-chat-question=cargo]').waitFor();
      assert.match(await page.locator('[data-chat-reply=address1]').innerText(), /나중에 입력/);
    }
    if (!van) assert.doesNotMatch(await price.innerText(), /기존 도착지 기준/);
    assert(!previewRequests.some((body) => body.includes('미전송 도착지')));
    assert.deepEqual(errors, []);
    console.log(van ? '용달' : '포장', '검색 결과와 상세주소 유지, 재입력·미정 처리, 주소 중복 없음');
  } catch (error) {
    await capture('error');
    console.error(await current.innerText().catch(() => ''), errors);
    throw error;
  } finally {
    await page.close();
  }
}

(async () => {
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const van of [false, true]) await verify(browser, van);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
