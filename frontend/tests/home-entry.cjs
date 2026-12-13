const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  pw = require(process.env.PW || 'playwright');
const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
const home = origin + '/?moveArea=11to20&moveType=full';
(async () => {
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    await Promise.all(
      [320, 360, 390].map(async (width) => {
        const context = await b.newContext({
          viewport: { width, height: width === 320 ? 640 : width === 360 ? 740 : 844 },
          isMobile: true,
          hasTouch: true,
          reducedMotion: 'reduce',
        });
        let p = await context.newPage();
        const errors = [];
        context.on('weberror', (e) => errors.push(String(e.error())));
        p.setDefaultTimeout(4500);
        const tap = (q) => p.locator(q).first().tap(),
          v = (x) => tap('[data-value="' + x + '"]');
        const snap = async (name) => {
          await p.waitForTimeout(240);
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
          if (process.env.SHOTS) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            await p.screenshot({ path: process.env.SHOTS + '/' + width + name + '.png' });
          }
        };
        await p.goto(home);
        assert.match(await p.locator('.home-selection').innerText(), /포장이사/);
        assert.equal(await p.locator('[data-key=size][aria-pressed=true]').count(), 0);
        await snap('home');
        await v('21~45평');
        await p.locator('#staffChoices').waitFor();
        await snap('accepted');
        assert.match(await p.locator('.last-answer').innerText(), /21~45평 · 포장이사/);
        assert(!p.url().includes('moveType'));
        await p.goto(home);
        await tap('[data-tool=recent]');
        await p.locator('#staffChoices').waitFor();
        assert.match(await p.locator('.last-answer').innerText(), /21~45평/);
        const next = await p.context().newPage();
        await next.goto(home);
        await next.locator('[data-tool=recent]').tap();
        await next.locator('#staffChoices').waitFor();
        await next.close();
        await p.close();
        p = await context.newPage();
        p.setDefaultTimeout(5000);
        await p.goto(home);
        await snap('prior');
        await tap('[data-act=startFresh]');
        assert.equal(await p.locator('.home-selection').count(), 0);
        await v('11~20평');
        await snap('services');
        assert.equal(await p.locator('main [data-tool=compare]').count(), 1);
        await tap('main [data-tool=compare]');
        await tap('#quoteTools [data-tool=guide]');
        await snap('guide');
        await tap('#quoteTools [data-tool=compare]');
        await p.locator('.service-compare').first().waitFor();
        await snap('compare');
        await tap('#quoteTools [data-tool=close]');
        await tap('header [data-tool=more]');
        await tap('#quoteTools [data-tool=library]');
        const archived = p.locator('.saved-item').filter({ hasText: '21~45평' });
        assert.match(await archived.innerText(), /포장이사/);
        await archived.locator('[data-tool=restore]').tap();
        await p.locator('#staffChoices').waitFor();
        assert.match(await p.locator('.last-answer').innerText(), /21~45평/);
        await p.close();
        p = await context.newPage();
        p.setDefaultTimeout(5000);
        await p.goto(home);
        await tap('[data-act=startFresh]');
        await tap('.truck');
        await snap('truck');
        for(const area of ['강서구','양천구']){
          await p.locator('[data-act=manualAddress]:visible').first().tap();
          await p.locator('#manual').fill(area); await p.locator('[data-act=useManual]').tap();
      await p.locator('[data-act=continueVanAddress]').tap();
        }
        await tap('[data-value=vehicle]');
        await addCargo(p,'냉장고');
        await snap('truckSelected');
        await tap('[data-act=cargoDone]');
        assert.match(await p.locator('.last-answer').innerText(),/냉장고/);
        assert.deepEqual(errors, []);
        await context.close();
        console.log('home entry PASS', width);
      }),
    );
  } finally {
    await b.close();
  }
})();
