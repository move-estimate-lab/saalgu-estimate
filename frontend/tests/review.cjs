const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addFromList} = require('./add-cargo.cjs');
const pw = require(process.env.PW || 'playwright'),
  assert = require('assert/strict');
(async () => {
  let b = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (let role of ['packed', 'truck']) {
      let p = await b.newPage({
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      p.setDefaultTimeout(4200);
      let l = (q) => p.locator(q).first(),
        tap = (q) => l(q).tap(),
        a = (k) => tap('[data-act=' + k + ']'),
        t = (k) => tap('[data-tool=' + k + ']:visible'),
        v = (k) => tap('[data-value="' + k + '"]'),
        fill = (q, x) => l(q).fill(x);
      async function manual(x) {
        await a('manualAddress');
        await fill('#manual', x);
        await a('useManual');
      }
      await p.goto(process.env.ORIGIN);
      if (role === 'packed') {
        await v('11~20평');
        await v('포장이사');
        await a('deferDate');
        await selectTestApartment(p);
        await p.locator('[data-unit-address]').fill('101동');
        await p.locator('[data-unit-address]').press('Enter');
        await openManualFloor(p);
        await fill('[data-field=f0]', '5');
        await a('showCarry');
        await a('liftRide');
        await continueCarryDetails(p);
        await manual('서울시 마포구 월드컵북로 123');
        await openManualFloor(p);
        await fill('[data-field=f1]', '3');
        await a('showCarry');
        await a('stairsOnly');
        await continueCarryDetails(p);
      } else {
        await tap('.truck');
        await manual('서울특별시 중구 세종대로 110');
        await a('continueVanAddress');
        await manual('서울특별시 용산구 한강대로 405');
        await a('continueVanAddress');
      await tap('[data-value=vehicle]');await a('cargoDone');await a('continueTrip');
      }
      await l('.overview').waitFor();
      await a('contactSection');
      await fill('[data-person=name]', '예시 고객');
      await p.locator('.review-route').waitFor();
      for (const step of [2, 3]) {
        const shortcut = '.review-answers [data-act=edit' + step + ']';
        await tap(shortcut);
        await l('.review-sheet').waitFor({ state: 'hidden' });
        await p.goBack();
        await l(shortcut).waitFor();
        assert.equal(await l('[data-person=name]').inputValue(), '예시 고객');
        assert(await l(shortcut).evaluate((el) => el === document.activeElement));
      }
      await t('quote');
      await tap('#quoteTools [data-tool=inventory]');
      for (let name of ['책상', '침대', '냉장고', '소파', '세탁기', '기타']) {
        await addFromList(p,name);
      }
      await fill('[data-item-description]', '분해가 필요한 큰 책장과 화분 두 개, 깨지기 쉬운 유리 선반');
      if (role === 'truck')
        await fill(
          '[data-cargo-draft]',
          '상하차를 직접 도울 수 있어요. 건물 앞에 주차하기 어려우니 도착하기 전에 연락 부탁드려요. 책장은 분해해 둘게요.',
        );
      await t('confirmItems');
      await l('#quoteTools').waitFor({ state: 'hidden' });
      for (let [width, height] of [
        [320, 640],
        [360, 740],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(310);
        let m = await p.evaluate(() => {
          let q = (s) => document.querySelector(s),
            top = (s) => Math.round(q(s).getBoundingClientRect().top);
          return {
            total: document.documentElement.scrollHeight,
            contact: top('[data-person=name]'),
            review: Math.round(q('.review-sheet').getBoundingClientRect().height),
            overflow: document.documentElement.scrollWidth > innerWidth,
            price: q('#reviewPrice').innerText,
          };
        });
        assert(!m.overflow);
        assert(await l('.review-route').isVisible());
        assert.equal(await p.locator('.review-answers > summary').count(), 0);
        console.log(JSON.stringify({ role, width, ...m }));
        if (width === 360 && process.env.SHOTS)
          await p.screenshot({ path: process.env.SHOTS + '/' + role + '.png' });

      }
      if (!process.env.BASELINE) {
        assert.equal(await p.locator('main [data-act=editService]').count(), 1);
        assert(await l('.review-answers [data-act=editService]').isVisible());
        if (role === 'packed') {
          const origin = l('.review-route .stop');
          assert.match(await origin.locator('.review-stop-address').innerText(), /살구아파트.*101동/);
          assert.equal(await origin.locator('[data-act=editFloor0] > span').innerText(), '5층');
          assert.equal(await origin.locator('[data-act=transport0] > span').innerText(), '엘리베이터 이용');
        }
        for (const width of [320, 360, 390]) {
          await p.setViewportSize({ width, height: 800 });
          if (role === 'truck') {
            const meeting = l('.meeting');
            if (!(await meeting.evaluate((el) => el.open))) await tap('.meeting>summary');
          }
          await p.evaluate(() => document.fonts.ready);
          const metrics = await p.evaluate(() => {
            const rect = (e) => e.getBoundingClientRect();
            const markers = [...document.querySelectorAll('.route-rail')].map(rect);
            const rows = [...document.querySelectorAll('.overview .summary-row')].map((row) => {
              const label = rect(row.querySelector('b')),
                value = rect(row.querySelector(':scope>span'));
              return {
                label: label.top + label.height / 2,
                value:
                  value.top + parseFloat(getComputedStyle(row.querySelector(':scope>span')).lineHeight) / 2,
                left: value.left,
              };
            });
            const points = markers.map((m, i) => ({
              marker: m.top,
              label:
                rect(document.querySelectorAll('.stop .review-stop-caption>b')[i]).top +
                rect(document.querySelectorAll('.stop .review-stop-caption>b')[i]).height / 2,
            }));
            return {
              rows,
              points,
              gap: markers[1].top - markers[0].bottom,
              overflow: document.documentElement.scrollWidth - innerWidth,
            };
          });
          assert.equal(metrics.overflow, 0);
          assert(Math.abs(metrics.gap) < 1);
          for (const { marker, label } of metrics.points) assert(Math.abs(marker - label) < 1);
          for (const row of metrics.rows) {
            assert(Math.abs(row.label - row.value) < 1);
            assert(Math.abs(row.left - metrics.rows[0].left) < 1);
          }
          await l('.review-route').evaluate((e) => e.scrollIntoView({ block: 'center' }));
          await p.waitForTimeout(250);
          if (process.env.SHOTS)
            await p.screenshot({ path: process.env.SHOTS + '/' + role + width + 'Rail.png' });
        }
        if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + role + 'Details.png' });
        assert((await l('.overview').innerText()).includes('유리 선반'));
        await tap('.overview [data-tool=inventory]');
        await tap('#quoteTools [data-tool=plus]');
        await t('confirmItems');
        await l('#quoteTools').waitFor({ state: 'hidden' });
        assert(await l('.review-route').isVisible());
        assert(await l('[data-person=name]').isVisible());
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
