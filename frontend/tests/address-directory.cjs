// Keep the bundled directory, both address selections and the van scope on a real local server.
// Simulate the primary lookup being unavailable. No requests leave loopback.
const { PW, WK, CHROME, ORIGIN, SHOTS, SIZES = '320x480,390x800' } = process.env;
const assert = require('node:assert/strict');
const { deferTripDetails } = require('./chat-trip-answers.cjs');
const fs = require('node:fs');
const path = require('node:path');
assert.equal(process.env.REVIEW_ONLY, '1');
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
async function run(browser, size) {
  const [width, height] = size.split('x').map(Number);
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: width < 800,
    reducedMotion: 'reduce',
    locale: 'ko-KR',
    serviceWorkers: 'block',
  });
  const errors = [];
  p.on('pageerror', (err) => errors.push(err.message));
  p.setDefaultTimeout(6500);
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== ORIGIN) return r.abort();
    if (u.pathname === '/api/address-search') return r.fulfill({ json: { provider: 'postcode' } });
    if (u.pathname.startsWith('/api/') && !['/api/preview', '/api/buildings'].includes(u.pathname)) {
      errors.push(u.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const shot = async (n) => {
    await p.waitForTimeout(240);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, size + '-' + n + '.png'), scale: 'css' });
  };
  const trigger = p.getByRole('button', { name: '주소 검색', exact: true });
  const frame = p.frameLocator('#inlineSearch');
  const input = frame.getByRole('searchbox');
  const manual = frame.getByRole('button', { name: '입력한 주소 사용' });
  const unit = p.locator('[data-unit-address]').first();
  const action = async (name) =>
    p
      .locator('[data-act=' + name + ']:visible')
      .first()
      .tap();
  const road = '자하문로36길 16-14';
  try {
    await p.goto(ORIGIN);
    await p.locator('.truck').tap();
    await trigger.tap();
    await input.waitFor();
    await shot('open');
    await frame.getByRole('button', { name: '직접 입력', exact: true }).tap();
    await p.locator('#inlineSearch').waitFor({ state: 'detached' });
    await p.waitForFunction(() => document.activeElement?.id === 'chatStreet');
    await trigger.tap();
    await input.fill('자하문로36길 1614');
    await frame.getByText('일치하는 건물이', { exact: false }).waitFor();
    await manual.waitFor();
    await shot('no-match');
    await input.fill(road);
    const resultRow = frame.getByRole('button', { name: /자하문로36길 16-14/ });
    await resultRow.waitFor();
    assert.equal(await manual.count(), 0);
    assert.equal(await resultRow.count(), 1);
    await shot('found');
    await resultRow.tap();
    await unit.fill('201호');
    await action('continueVanAddress');
    await trigger.tap();
    await input.fill('강남구청');
    const civic = frame.getByRole('button', { name: /강남구청.*학동로 426/ });
    await civic.waitFor();
    assert.equal(await manual.count(), 0);
    await shot('office');
    await civic.tap();
    await unit.fill('503호');
    await action('continueVanAddress');
    await p.locator('[data-act=vanOption]').first().waitFor();
    await shot('route');
    const route = p.getByRole('region', { name: '이동 경로' });
    const routeText = await route.innerText();
    for (const text of [road, '201호', '학동로 426', '503호']) assert(routeText.includes(text), text);
    const buttons = await p
      .locator('[data-act=vanOption]:visible, .van-scope [data-tool=allVanRates]:visible')
      .evaluateAll((els) =>
        els.map((el) => {
          const { top, bottom, left, width, height } = el.getBoundingClientRect();
          return { top, bottom, hit: el.contains(document.elementFromPoint(left + width / 2, top + height / 2)) };
        }),
      );
    assert.equal(buttons.length, 5);
    assert(
      buttons.every((e) => e.hit && e.top >= 0 && e.bottom <= height + 1),
      JSON.stringify(buttons),
    );
    const compare = p.locator('.van-scope [data-tool=allVanRates]');
    const position = await compare.boundingBox();
    // locator.tap() scrolls even a fully visible button to the CSS scroll
    // padding before dispatch. Tap the actual coordinates without that help.
    await p.touchscreen.tap(position.x + position.width / 2, position.y + position.height / 2);
    const panel = p.locator('#quoteTools[open]');
    await panel.locator('.service-compare [data-value=vehicle]').waitFor();
    await shot('rates');
    await p.goBack();
    await panel.waitFor({ state: 'hidden' });
    await p.waitForTimeout(240);
    assert.equal(await route.innerText(), routeText);
    assert(Math.abs((await compare.boundingBox()).y - position.y) < 2, 'scope moved after comparison');
    assert(await compare.evaluate((el) => el === document.activeElement), 'lost comparison focus');
    await p.reload();
    await route.waitFor();
    assert.equal(await route.innerText(), routeText);
    await p.locator('[data-act=vanOption][data-value=vehicle]').tap();
    await action('cargoDone');
    await action('continueTrip');
    await deferTripDetails(p);
    const review = p.locator('.review-answers');
    await review.waitFor();
    await shot('review');
    for (const expected of [road, '201호', '학동로 426', '503호'])
      assert((await review.textContent()).includes(expected), expected + ' missing after reload');
    assert.deepEqual(errors, []);
    console.log(size, '두 주소와 호수, 도로명 부번, 용달 5개 버튼, 요금 비교 복귀, 새로고침 후 견적 통과');
  } catch (e) {
    await shot('failed').catch(() => {});
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const b = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const size of SIZES.split(',')) await run(b, size);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
