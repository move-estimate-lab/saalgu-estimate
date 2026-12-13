const {continueCarryDetails} = require('./carry-steps.cjs');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    for (const van of [false,true]) {
      const context = await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      const page = await context.newPage();
      page.setDefaultTimeout(4500);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const action = key => page.locator('[data-act='+key+']:visible').first().tap();
      const area = async value => {
        await page.locator('.address-search-trigger').waitFor();
        assert.equal(await page.locator('main [data-act=keepAddress]').count(),0);
        await action('manualAddress');
        await page.locator('#manual').fill(value);
        await action('useManual');
      };
      let visits = 0;
      const keepAddress = async () => {
        const button = page.locator('.dock-step [data-act=keepAddress]');
        await button.waitFor();
        if (++visits % 2 === 0) {
          await action('openAddressSearch');
          await page.locator('#inlineSearch').waitFor();
          assert.equal(await page.locator('.address-query').count(),0);
          await action('closeLookup');
          await page.locator('.address-search-trigger').waitFor();
        }
        await button.tap();
      };
      const unit = i => page.locator('[data-field=detail'+i+']');
      const stops = ['서울 역삼동','서울 잠실동'];
      const rooms = ['101동 502호','301호'];
      await page.goto(ORIGIN);
      if (van) {
        await page.locator('.truck').tap();
        for (const [i,stop] of stops.entries()) {
          await area(stop);await unit(i).fill(rooms[i]);
          await page.goBack();
          await page.locator('.address-search-trigger').waitFor();await keepAddress();
          assert.equal(await unit(i).inputValue(),rooms[i]);
          await action('continueVanAddress');
        }
        await page.locator('[data-value=together]').tap();
      } else {
        for (const v of ['11~20평','포장이사']) await page.locator('[data-value="'+v+'"]').tap();
        await action('deferDate');
      }
      for (const [i,stop] of stops.entries()) {
        if (!van) {
          await area(stop);await unit(i).fill(rooms[i]);
          await page.goBack();await page.locator('.address-search-trigger').waitFor();
          await page.reload();await keepAddress();
          assert.equal(await unit(i).inputValue(),rooms[i]);
          await action('showCarry');
        }
        await action('showCarry');
        const method = page.locator('.quick-transport:visible');
        await method.waitFor();
        const gap = await method.evaluate(el => el.querySelector('.carry').getBoundingClientRect().top - el.querySelector('.carry-heading').getBoundingClientRect().bottom);
        assert(gap>=10, '제목과 첫 운반 선택지의 간격 '+gap);
        if (i && van) {
          await page.locator('.van-recap > summary').tap();
          await page.locator('.van-recap [data-act=vanJump][data-value=origin]').tap();
          await keepAddress();assert.equal(await unit(0).inputValue(),rooms[0]);
          await action('continueVanAddress');
          await method.waitFor();
          assert.match(await page.locator('[data-answer=togglePlace]').innerText(),/도착지/);
        }
        await action('stairsOnly');
        if (van) {
          await page.locator(i ? '.cargo-picker' : '#floorValue').waitFor();
          assert.equal(await page.locator('#finish').count(),0);
        }
        await action('back');await method.waitFor();
        if (!i) {
          const fresh = await page.context().newPage();
          await fresh.goto(ORIGIN);
          await fresh.locator('[data-tool=recent]:visible').tap();
          await fresh.locator('.quick-transport').waitFor();
          assert.equal(await fresh.locator('[data-act=stairsOnly]').getAttribute('aria-pressed'),'true');
          await fresh.locator('header [data-act=back]').tap();
          await fresh.locator('#floorValue:visible').waitFor();
          if (!van) {
            await fresh.locator('header [data-act=back]').tap();
            assert.equal(await fresh.locator('[data-field=detail0]').inputValue(),rooms[0]);
            await fresh.locator('header [data-act=back]').tap();
            assert(await fresh.locator('.dock-step [data-act=keepAddress]').isVisible());
          }
          await fresh.close();
        }
        await action('back');
        assert.equal(await page.locator('#floorValue').inputValue(), i ? '3' : '5');
        await action('showCarry');assert(await page.locator('[aria-pressed=true][data-act=stairsOnly]').count());
        await action('stairsOnly');await continueCarryDetails(page);
      }
      if (van) {
        await page.locator('.cargo-picker').waitFor();
        await action('back');await page.locator('.quick-transport').waitFor();
        await action('stairsOnly');await page.locator('.cargo-picker').waitFor();
      } else {
        await page.locator('#reviewPrice').waitFor();
        await page.locator('.review-route').waitFor();
        const editAddress = page.locator('.review-answers [data-act=edit2]');
        await editAddress.tap();await page.locator('.address-search-trigger').waitFor();await keepAddress();
        await unit(0).fill('변경취소');await action('showCarry');await action('back');
        assert.equal(await unit(0).inputValue(),'변경취소');
        await action('cancelEdit');await editAddress.waitFor();assert.match(await editAddress.innerText(),/502호/);
        await editAddress.tap();await keepAddress();await unit(0).fill('101동 503호');
        await action('showCarry');
        await page.locator('#floorValue').fill('6');
        await page.getByRole('button', {name:'수정 저장하기',exact:true}).tap();
        await editAddress.waitFor();
        await page.reload();
        assert.match(await page.locator('.review-answers [data-act=editFloor0]').innerText(), /6층/);
        assert.match(await page.locator('.review-answers [data-act=transport0]').innerText(), /계단/);
        await editAddress.waitFor();assert.match(await editAddress.innerText(),/503호/);
        await action('unit1');await unit(1).fill('302호');await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
        const destination = page.locator('.review-answers [data-act=edit3]');
        assert.match(await destination.innerText(),/302호/);
        await editAddress.tap();await area('서울 망원동');
        assert.equal(await unit(0).inputValue(),'');
        await unit(0).fill('201호');await action('showCarry');await page.locator('#floorValue').waitFor();await action('showCarry');await action('liftRide');await continueCarryDetails(page);
        assert.match(await editAddress.innerText(),/망원동/);
        assert.match(await destination.innerText(),/302호/);
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(van ? '용달 통과' : '포장이사 통과');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
