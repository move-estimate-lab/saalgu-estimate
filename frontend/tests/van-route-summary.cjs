const { deferTripDetails } = require('./chat-trip-answers.cjs');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { selectTestApartment } = require('./kakao-address.cjs');
const { PW, WK, CHROME, ORIGIN, WIDTH, HEIGHT, SHOTS } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function verify(browser, deferred) {
  const width = Number(WIDTH || 390);
  const page = await browser.newPage({
    viewport: { width, height: Number(HEIGHT || 800) },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const act = (name) =>
    page
      .locator('[data-act="' + name + '"]:visible')
      .first()
      .tap();
  const route = page.getByRole('region', { name: '이동 경로' });
  const row = (stop) => route.getByRole('button', { name: stop + ' 주소 수정', exact: true });
  const base = [
    width === 320 ? '경기도 성남시 분당구 판교역로 235 에이치스퀘어 엔동' : '서울 마포구 월드컵로 120',
    '서울 서대문구 연희로 48',
  ];
  const units = ['101동 201호', '503호'];
  const unit = page.getByRole('textbox', { name: /상세주소/ });
  const sheet = page.locator('dialog[data-estimate-sheet][open]');
  const street = sheet.getByRole('textbox', { name: '주소 직접 입력' });
  const heading = page.locator('#chat-question');
  const pending = '주소 미정';
  const geometry = () =>
    page.evaluate(() => {
      const rect = (selector) => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
      };
      return ['header', '[aria-label="이동 경로"]', '[data-act=vanOption]'].flatMap(rect);
    });
  const stable = async () => {
    await route.waitFor();
    await page.waitForTimeout(350);
    const first = await geometry();
    await page.waitForTimeout(300);
    const second = await geometry();
    assert(
      second.every((v, i) => Math.abs(v - first[i]) <= 1),
      'settled layout changes',
    );
    return first;
  };
  async function check(stop, address, detail) {
    assert((await row(stop).innerText()).includes(address));
    if (detail) assert((await row(stop).innerText()).includes(detail));
    for (const value of [address, detail].filter((v) => v && v !== pending))
      assert.equal(
        (await page.locator('main').innerText()).split(value).length - 1,
        1,
        value + ' duplicated',
      );
  }
  async function restored(stop) {
    await sheet.waitFor({ state: 'hidden' });
    await row(stop).waitFor();
    assert((await heading.innerText()).includes('직접 옮기세요'));
    assert.equal(await page.locator('[data-act=vanOption]:visible').count(), 4);
    await page.waitForFunction(
      (label) => document.activeElement?.getAttribute('aria-label') === label,
      stop + ' 주소 수정',
      { timeout: 3500 },
    );
  }
  async function manual(address) {
    await street.fill(address);
  }
  try {
    await page.addInitScript(() => {
      window.routeEntries = [];
      // Chat remains mounted behind the editor. Start a new sample only when
      // the committed address itself changes, not on opening/cancelling a sheet.
      let active = null;
      function sample() {
        const summary = document.querySelector('[aria-label="이동 경로"]');
        const question = document.querySelector('#chat-question') || document.querySelector('.van-scope h1');
        const choice = document.querySelector('[data-act=vanOption]');
        if (summary && choice && question) {
          if (active !== summary.textContent) window.routeEntries.push([]);
          const y = (el) => el.getBoundingClientRect().top;
          window.routeEntries
            .at(-1)
            .push([y(document.querySelector('header')), y(summary) - y(question), y(choice) - y(question)]);
          active = summary.textContent;
        } else active = null;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await page.goto(ORIGIN);
    await page.locator('.truck').tap();
    for (const [i, address] of base.entries()) {
      if (deferred) {
        await act(i ? 'pending' : 'deferOrigin');
        continue;
      }

      await page.locator('#chatStreet').fill(address);
      await act('sendChatStreet');

      await unit.fill(units[i]);
      await act('continueVanAddress');
    }
    await stable();
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'horizontal overflow',
    );
    const first = await row('출발지').boundingBox(),
      last = await row('도착지').boundingBox();
    assert(first.y >= 0 && last.y + last.height <= Number(HEIGHT || 800), 'both stops in viewport');
    const option = await page.locator('[data-act=vanOption]').first().boundingBox();
    assert(option.y + option.height <= Number(HEIGHT || 800), 'first choice not fully visible at entry');
    const flag = 'C' + '-' + width + (deferred ? '-미정' : '');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, flag + '.png'), scale: 'css' });
    await check('출발지', deferred ? pending : base[0], deferred ? '' : units[0]);
    await check('도착지', deferred ? pending : base[1], deferred ? '' : units[1]);
    const opening = await geometry();
    await row('출발지').tap();

    await sheet.waitFor();
    assert.deepEqual(await geometry(), opening, 'opening a chat sheet moved the route');

    if (deferred) await manual(base[0]);
    // A nested address lookup may be dismissed without losing the in-progress unit.
    await unit.fill('102동 302호');
    await page.getByRole('button', { name: '주소 검색', exact: true }).tap();
    await page.getByRole('dialog', { name: '출발지 주소 검색' }).waitFor();
    await page.getByRole('button', { name: '주소 검색 닫기' }).tap();
    await unit.waitFor();
    assert.equal(await unit.inputValue(), '102동 302호');
    if (SHOTS && !deferred) await page.screenshot({ path: join(SHOTS, flag + '-수정.png'), scale: 'css' });
    await sheet.getByRole('button', { name: '주소 저장' }).tap();
    await restored('출발지');
    await check('출발지', base[0], '102동 302호');
    await check('도착지', deferred ? pending : base[1], deferred ? '' : units[1]);
    if (!deferred) {
      await row('출발지').tap();
      await selectTestApartment(page, sheet);
      assert.equal(await street.inputValue(), '살구아파트');
      assert.equal(await unit.inputValue(), '');
      await sheet.locator('.sheet-close').tap();
      await restored('출발지');
      await check('출발지', base[0], '102동 302호');
    }
    const before = await stable();
    await row('도착지').tap();
    await manual('서울 용산구 한강대로 405');
    await unit.fill('변경 취소할 호수');
    await page.goBack();
    await restored('도착지');
    await check('도착지', deferred ? pending : base[1], deferred ? '' : units[1]);
    const after = await stable();
    const movement = Math.max(...before.map((v, i) => Math.abs(v - after[i])));
    assert(movement <= 1, 'cancel shifted restored scope: ' + movement);
    await row('도착지').tap();
    await manual('서울 강남구 테헤란로 152');
    await unit.fill('나동 1805호');
    await unit.press('Enter');
    await restored('도착지');
    await check('도착지', '서울 강남구 테헤란로 152', '나동 1805호');
    await check('출발지', base[0], '102동 302호');
    const entryShift = await page.evaluate(() =>
      Math.max(
        0,
        ...window.routeEntries.flatMap((frames) =>
          [0, 1, 2].map(
            (i) =>
              Math.max(...frames.map((frame) => frame[i])) - Math.min(...frames.map((frame) => frame[i])),
          ),
        ),
      ),
    );
    assert(entryShift <= 1, 'layout changed after scope painted: ' + entryShift);
    await page.reload();
    await row('도착지').waitFor();
    await check('도착지', '서울 강남구 테헤란로 152', '나동 1805호');
    await check('출발지', base[0], '102동 302호');
    await page.locator('[data-act=vanOption][data-value=vehicle]').tap();
    await act('cargoDone');
    await act('continueTrip');
    await deferTripDetails(page);
    await page.locator('.review-answers').waitFor();
    assert.deepEqual(errors, []);
    console.log(flag, '통과 / 취소 전후 좌표 차이', movement, 'px / 진입 프레임 배치 변화', entryShift, 'px');
  } catch (error) {
    console.error(
      deferred,
      await page
        .locator('main')
        .innerText()
        .catch(() => ''),
      errors,
    );
    throw error;
  } finally {
    await page.close();
  }
}
(async () => {
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    for (const deferred of [false, true]) await verify(browser, deferred);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
