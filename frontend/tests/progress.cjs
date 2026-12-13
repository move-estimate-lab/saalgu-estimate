const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const route of ['packing', 'carry', 'vehicle']) {
      const page = await browser.newPage({
        viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const first = q => page.locator(q).first();
      const tap = q => first(q).tap();
      const act = name => tap('[data-act=' + name + ']:visible');
      const choice = value => tap('[data-value="' + value + '"]:visible');
      let previous = 0;
      const check = async label => {
        const caption = first('main > em');
        await caption.filter({ hasText: label }).waitFor();
        const width = await page.locator('.question-progress').evaluate(bar =>
          [...bar.querySelectorAll('.on')].reduce((n, item) => n + item.getBoundingClientRect().width, 0));
        assert(width > previous, label + ' should advance from ' + previous + ', got ' + width);
        previous = width;
        console.log(route, await caption.innerText(), Math.round(width));
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + route + Math.round(width) + '.png', scale: 'css' });
      };
      await page.goto(process.env.ORIGIN || 'http://127.0.0.1:48762');
      await check('집 크기');
      if (route === 'packing') {
        await choice('11~20평');
        await check('이사 방식');
        await choice('포장이사');
      } else {
        await tap('.truck');
      }
      if(route==='packing'){
        await check('이사 일정');
        await act('deferDate');
      }
      await check('출발지');
      await act('manualAddress');
      await first('#manual').fill('서울 마포구'); await act('useManual');
      if(route!=='packing'){
        await act('continueVanAddress');
        await check('도착지');await act('pending');
          await check('옮길 짐');await act('finishPackingInventory');
        await check('운반 도움');await choice(route==='carry'?'crew':'vehicle');
      }
      if(route!=='vehicle'){
        await check(route==='packing'?'상세주소':'층수');
        await openManualFloor(page);
        await first('[data-field=f0]').fill('3');
        await act('showCarry');
        await check('운반');
        await first('[data-act=stairsOnly]').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const top = document.querySelector('.question-progress').getBoundingClientRect().top;
          return top >= document.querySelector('header').getBoundingClientRect().bottom - 1 && top < innerHeight;
        });
        await act('stairsOnly');
        await continueCarryDetails(page);
      }
        if(route==='packing'){
          await check('도착지');await act('pending');
        }else{
          await check('옮길 짐');await addCargo(page,'냉장고');await act('cargoDone');
          await check('이사 일정');await act(route==='vehicle'?'continueTrip':'deferDate');
        }
      await check('예상 견적');
      const barState = () => first('.question-progress').evaluate(bar => ({
        top: bar.getBoundingClientRect().top,
        height: bar.getBoundingClientRect().height,
        filled: bar.querySelectorAll('.on').length,
        total: bar.children.length,
      }));
      const original = await barState();
      await page.locator('.review-route').waitFor();
      await tap('.review-answers [data-act=edit2]');
      await first('main > em').filter({ hasText: '수정 중' }).waitFor();
      assert.deepEqual(await barState(), original);
      await page.goBack();
      await first('main > em').filter({ hasText: '예상 견적' }).waitFor();
      assert.deepEqual(await barState(), original);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
})();
