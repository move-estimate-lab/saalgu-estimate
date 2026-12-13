// Follow the first visible fare without manually scrolling to a hidden action.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { addCargo } = require('./add-cargo.cjs');
const { PW, CHROME, WK, ORIGIN, SHOTS } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
async function run(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
  });
  const id = 'C' + '-' + width + 'x' + height;
  const errors = [];
  p.setDefaultTimeout(5500);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== ORIGIN) return r.abort();
    if (u.pathname.startsWith('/api/') && u.pathname !== '/api/preview') {
      errors.push(u.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const capture = async (name) => {
    if (!SHOTS) return;
    mkdirSync(SHOTS, { recursive: true });
    await p.screenshot({ path: SHOTS + '/' + id + '-' + name + '.png', scale: 'css' });
  };
  const panel = p.locator('#quoteTools[open]');
  const listed = panel.locator('.service-compare [data-tool=previewVan][data-value=vehicle]');
  const submit = panel.locator('.panel-footer [data-tool=applyService]');
  const amount = panel.locator('.matched-rate strong').first();
  const act = (name) =>
    p
      .locator('[data-act=' + name + ']:visible')
      .first()
      .tap();
  const street = p.locator('#chatStreet');
  async function touch(el) {
    await el.waitFor();
    await p.waitForTimeout(150);
    const pt = await el.evaluate((node) => {
      const r = node.getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      return {
        x,
        y,
        visible: r.top >= -1 && r.bottom <= innerHeight + 1 && node.contains(document.elementFromPoint(x, y)),
      };
    });
    assert(pt.visible, id + ' hidden action ' + (await el.innerText()));
    await p.touchscreen.tap(pt.x, pt.y);
  }
  const position = () =>
    panel.evaluate((dialog) =>
      [
        ...dialog.querySelectorAll(
          '.panel-head, .matched-rate strong, .match-choices button, .panel-footer button',
        ),
      ].map((x) => x.getBoundingClientRect().top),
    );
  try {
    await p.goto(ORIGIN);
    await touch(p.locator('.truck'));
    await street.fill('작성하던 출발지');
    await touch(p.locator('.dock-open'));
    await listed.waitFor();
    const listedPrice = await listed.locator('strong').innerText();
    const scroll = await panel.locator('.tool-body').evaluate((el) => el.scrollTop);
    await touch(listed);
    assert.equal(await amount.innerText(), listedPrice);
    const first = await position();
    assert.equal(first.length, 6);
    await capture('vehicle');
    for (const key of ['together', 'crew', 'vehicle']) {
      await touch(panel.locator('.match-choices [data-value=' + key + ']'));
      assert(
        (await position()).every((y, i) => Math.abs(y - first[i]) <= 1),
        id + ' jump to ' + key,
      );
      assert.equal(await panel.locator('.match-choices [aria-pressed=true]').count(), 1);
    }
    for (const back of [() => touch(panel.locator('.panel-back')), () => p.goBack()]) {
      await back();
      await listed.waitFor();
      assert.equal(await panel.locator('.tool-body').evaluate((el) => el.scrollTop), scroll);
      assert(await listed.evaluate((el) => el === document.activeElement), id + ' focus');
      await touch(listed);
    }
    await touch(panel.locator('[data-tool=refineCompare]'));
    await addCargo(p, '책상');
    await touch(p.getByRole('button', { name: '반영하고 다시 비교하기' }));
    await amount.waitFor();
    assert.notEqual(await amount.innerText(), listedPrice);
    assert.match(await panel.locator('.matched-rate').innerText(), /책상 1개/);
    const agreed = await amount.innerText();
    await capture('desk');
    await touch(submit);
    await panel.waitFor({ state: 'hidden' });

    assert.equal(await street.inputValue(), '작성하던 출발지');
    assert.equal(await p.locator('[data-act=deferOrigin]').count(), 0);
    await p.getByRole('button', { name: '주소 지우기', exact: true }).tap();
    assert.equal(await street.inputValue(), '');

    await act('deferOrigin');
    await act('pending');
    await p.locator('[data-chat-question=cargo] [data-act=addChatItems]').waitFor();
    assert.equal(await p.locator('[data-act=vanOption]:visible').count(), 0);
    await act('cargoDone');
    await p
      .getByRole('button', { name: /^아직 미정이에요/ })
      .first()
      .tap();
    await act('skipTripText');
    await p.locator('[data-act=answerRide][data-value=no]').tap();

    await p.locator('.review-answers').waitFor();
    assert.equal(
      await p
        .locator('.review-answers [data-tool=inventory] [role=listitem]')
        .filter({ hasText: '책상' })
        .getByText('1개', { exact: true })
        .count(),
      1,
    );
    assert.equal(await p.locator('#reviewPrice').innerText(), agreed);
    await capture('review');
    assert.deepEqual(errors, []);
    console.log(id, '전체 비교 → 운반 조건 → 뒤로 두 경로, 짐 반영, 주소 복귀, 견적 일치');
  } catch (e) {
    await capture('failure');
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  const b = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const [width, height] of [
      [320, 480],
      [390, 800],
    ])
      await run(b, width, height);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
