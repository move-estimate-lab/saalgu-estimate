const {openManualFloor} = require('./manual-floor.cjs');
const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    await Promise.all(
      [320, 360, 390].map(async (width) => {
        const height = width === 320 ? 640 : width === 360 ? 740 : 844;
        const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
        const p = await b.newPage({
          viewport: { width, height },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        });
        p.setDefaultTimeout(4200);
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        const l = (q) => p.locator(q + ':visible').first(),
          t = (q) => l(q).tap(),
          a = (k) => t('[data-act=' + k + ']'),
          v = (k) => t('[data-value="' + k + '"]'),
          f = (k) => l('[data-field=' + k + ']');
        const snap = async (name) => {
          await p.waitForTimeout(280);
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
          if (process.env.SHOTS) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            await p.screenshot({ path: process.env.SHOTS + '/' + width + name + '.png' });
          }
        };
        async function choices() {
          await t('.plan-recap>summary');
          await a('editService');
        }
        await p.goto(origin);
        await v('11~20평');
        await snap('choices');
        assert.equal(await p.locator('[data-act=needStorage]').count(), 0);
        await v('포장이사');
        const rect = await l('[data-act=addStorage]').boundingBox();
        assert(rect.y > 45 && rect.y + rect.height < height);
        await a('addStorage');
        assert.equal(await p.locator('main .packing-field').count(), 0);
        assert(await f('pickupDate').isVisible());
        await snap('storage');
        assert.match(await l('.dock-open').getAttribute('aria-label'), /보관료 별도/);
        await f('storagePeriod').fill('10일');
        assert.match(await l('.storage-result').innerText(), /20~30만 원/);
        assert.match(await l('.plan-recap').textContent(), /포장이사/);
        assert.match(await l('.dock-open').getAttribute('aria-label'), /포장비 포함/);
        assert.match(await l('.dock-open').innerText(), /186~240만 원/);
        assert.match(await l('.dock-open').getAttribute('aria-label'), /보관료 20~30만 원 포함/);
        await f('storagePeriod').evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await snap('tenDays');
        await t('.dock-open');
        assert.match(await l('#quoteTools').innerText(), /보관소에서 새집/);
        assert.doesNotMatch(await l('#quoteTools').innerText(), /포장 범위는 별도 협의/);
        assert.match(await l('#quoteTools .price-card').innerText(), /두 번 운송[\s\S]*새집 정리 포함[\s\S]*사다리차/);
        await t('#quoteTools [data-tool=close]');
        await choices();
        await v('포장이사');
        await a('next');
        await l('#dateQuestion').waitFor();
        assert.match(await l('.plan-recap').textContent(), /포장이사/);
        await t('[data-answer=removeStorage]');
        assert.equal(await p.locator('[data-field=storagePacking]').count(),0);
        assert.match(await l('.dock-open').getAttribute('aria-label'), /주방·옷 포장과 새집 정리 포함/);
        assert.match(await l('.dock-open').getAttribute('aria-label'), /전담 포장 12~18만 원 포함/);
        await t('.dock-open');
        assert.match(await l('#quoteTools').innerText(), /전담 포장[\s\S]*12~18만 원/);
        await t('#quoteTools [data-tool=close]');
        await snap('packing');
        await choices();
        await t('[data-tool=compare]');
        const packed = await l('.service-compare').innerText();
        assert.match(packed, /102~130만 원/);
        assert.match(packed, /포장 포함/);
        assert.doesNotMatch(packed, /\+12/);
        await snap('included');
        await t('#quoteTools [data-tool=close]');
        await a('next');
        await a('addStorage');
        await l('#dateQuestion').waitFor();
        assert.equal(await f('storagePeriod').inputValue(), '10일');
        assert.match(await l('.plan-recap').textContent(), /포장이사/);
        await p.close();
        const van = await b.newPage({
          viewport: { width, height },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        });
        van.setDefaultTimeout(4200);
        van.on('pageerror', (e) => errors.push(e.message));
        await van.goto(origin);
        await van.locator('.truck').tap();
        await van.locator('[data-act=manualAddress]').tap();
        await van.locator('#manual').fill('서울 강남구');
        await van.locator('[data-act=useManual]').tap();
        await van.locator('[data-act=continueVanAddress]').tap();
        await van.locator('[data-act=manualAddress]:visible').first().tap();
        await van.locator('#manual').fill('서울 관악구'); await van.locator('[data-act=useManual]').tap();
        await van.locator('[data-act=continueVanAddress]').tap();
        assert.match(await van.locator('.van-options').innerText(),/추가 인력/);
        await van.locator('[data-value=unsure]').tap();
        await van.goBack();
        await van.locator('[data-value=crew]').tap();
        await openManualFloor(van);
        await van.locator('[data-field=f0]').fill('2');
        await van.locator('[data-act=showCarry]').tap();
        await van.locator('[data-act=stairsOnly]').tap();
        assert.equal(await van.locator('.quick-transport').count(),0);
        assert.equal(await van.locator('[data-field=helpers0]').count(),0);
        await openManualFloor(van);
        await van.locator('[data-field=f1]').fill('2');
        await van.locator('[data-act=showCarry]').tap();
        await van.locator('[data-act=stairsOnly]').tap();
        assert.equal(await van.locator('[data-field=helpers1]').count(),0);
        for(const name of ['침대','책상']) await addCargo(van,name);
        await van.locator('[data-act=cargoDone]').tap();
        await van.locator('[data-act=deferDate]').tap();
        await van.locator('.review-route').waitFor();
        await van.locator('.review-answers [data-act=carryDetails0]').tap();
        const helper = van.locator('[data-field=helpers0]');
        assert.equal(await helper.inputValue(), '없음');
        const originalAmount = await van.locator('.dock-open b').innerText();
        await helper.selectOption('2명 이상');
        assert.equal(await van.locator('.dock-open b').innerText(), originalAmount);
        assert.equal(await helper.inputValue(), '2명 이상');
        await helper.selectOption('없음');
        await helper.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await van.waitForTimeout(300);
        assert.equal(await helper.inputValue(), '없음');
        if (process.env.SHOTS) await van.screenshot({ path: process.env.SHOTS + '/' + width + 'helper.png' });
        await van.locator('[data-act=next]:visible').first().tap();
        await van.locator('.review-answers [data-act=carryDetails1]').tap();
        const destinationHelp = van.locator('[data-field=helpers1]');
        assert.equal(await destinationHelp.inputValue(), '없음');
        await destinationHelp.selectOption('1명');
        assert.match(await van.locator('.dock-open').getAttribute('aria-label'), /추가 1명 포함/);
        await destinationHelp.selectOption('없음');
        await van.locator('[data-act=next]:visible').first().tap();
        assert.match(await van.locator('.review-pricing h1').innerText(), /추가 1명 포함/);
        await van.locator('.review-route').waitFor();
        const sharedHelp = van.locator('.review-route > .review-stop-row').filter({hasText: '함께 들 사람'});
        assert.equal(await sharedHelp.count(), 1);
        assert.match(await sharedHelp.innerText(), /없음 · 두 곳 모두/);
        assert.equal(await van.locator('.review-route :is([data-act=transport0], [data-act=transport1]):visible').count(), 2);
        assert.equal(await van.locator('#reviewPrice').innerText(), '44~60만 원');
        await van.waitForTimeout(300);
        if (process.env.SHOTS) await van.screenshot({ path: process.env.SHOTS + '/' + width + 'solo.png' });
        assert.deepEqual(errors, []);
        await van.close();
        console.log(width, 'storage, packing and help PASS');
      }),
    );
  } finally {
    await b.close();
  }
})();
