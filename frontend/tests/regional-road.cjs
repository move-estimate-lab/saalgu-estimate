const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict'),
  pw = require(process.env.PW || 'playwright');
(async () => {
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(17000);
    const requests = [],
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (r.url().includes('project-osrm.org')) requests.push(r.url());
    });
    p.on('requestfailed', (r) => console.log(r.url().split('?')[0], r.failure()?.errorText));
    let fail = true;
    if (!process.env.LIVE_ROAD)
      await p.route('https://router.project-osrm.org/**', (r) =>
        r.fulfill({ status: fail ? 503 : 200, json: { code: 'Ok', routes: [{ distance: 400000 }] } }),
      );
    const l = (q) => p.locator(q + ':visible').first(),
      t = (q) => l(q).tap(),
      a = (k) => t('[data-act=' + k + ']'),
      v = (k) => t('[data-value="' + k + '"]'),
      tool = (k) => t('[data-tool=' + k + ']');
    async function snap(n) {
      await p.waitForTimeout(300);
      console.log(n, (await l('main').innerText()).slice(0, 145));
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' });
    }
    await p.goto(process.env.ORIGIN);
    await t('.truck');
    for (const place of ['서울 중구', '부산 해운대구']) {
      await a('manualAddress');
      await l('#manual').fill(place); await a('useManual');
      await a('continueVanAddress');
    }
    await v('vehicle');await addCargo(p,'냉장고');await a('cargoDone');await a('continueTrip');
    await l('#reviewPrice').waitFor();
    await snap('direct');
    assert.match(await l('.distance-row').innerText(), /직선/);
    const first = await l('#reviewPrice').innerText();
    assert(parseInt(first) > 20);
    await tool('quote');
    await tool('distance');
    await snap('permission');
    assert.equal(requests.length, 0);
    if (!process.env.LIVE_ROAD) {
      const retry = l('[data-tool=regionalRoad]');
      const before = await retry.boundingBox();
      await tool('regionalRoad');
      await p
        .getByText(/경로를 찾지 못했어요/)
        .first()
        .waitFor();
      assert.equal(await p.locator('#reviewPrice').textContent(), first);
      assert(await retry.evaluate(el => el === document.activeElement));
      assert(Math.abs((await retry.boundingBox()).y - before.y) < 1);
      fail = false;
    }
    await tool('regionalRoad');
    await p.waitForFunction(
      () =>
        !document.querySelector('#quoteTools').open ||
        document.querySelector('#quoteTools .err')?.textContent,
    );
    await snap('road');
    assert.match(await l('.distance-row').innerText(), /도로/);
    assert(!requests.at(-1).includes('%'));
    if (!process.env.LIVE_ROAD) assert.equal(await l('#reviewPrice').innerText(), '88~92만 원');
    await p.reload();
    await l('#reviewPrice').waitFor();
    assert.match(await l('.distance-row').innerText(), /도로/);
    const count = requests.length;
    const road = await l('#reviewPrice').innerText();
    for (const action of ['distance', 'quote']) {
      if (action === 'distance') await tool('quote');
      await tool(action);
      const comparison = await l('.road-comparison').innerText();
      assert(comparison.includes(first));
      assert(comparison.includes(road));
      if (!process.env.LIVE_ROAD) assert.match(comparison, /14만 원 높아요/);
      assert(await l('.road-comparison').evaluate((el) => el.scrollWidth <= el.clientWidth));
      if (action === 'distance') await snap('roadCompare');
      await tool('close');
    }
    assert.equal(requests.length, count);
    if (process.env.TEST_HANDOFF === '1') {
      const total = await l('#reviewPrice').innerText();
      await a('contactSection');
      await l('[data-person=name]').fill('거리 검증');
      await l('[data-person=phone]').fill('01000000000');
      await t('[data-required]');
      await a('next');
      const receipt = await l('.receipt-id span').innerText();
      await p.goto(
        process.env.ORIGIN +
          '/?staff#' +
          require('node:fs').readFileSync(process.env.STAFF_KEY, 'utf8').trim(),
      );
      await p.locator('.staff-row').filter({ hasText: receipt }).tap();
      const brief = await l('.staff-brief').innerText();
      assert(brief.includes(total));
      assert.match(brief, /지역 간 도로/);
      await snap('roadStaff');
    }
    assert.deepEqual(errors, []);
    console.log('PASS');
  } finally {
    await b.close();
  }
})();
