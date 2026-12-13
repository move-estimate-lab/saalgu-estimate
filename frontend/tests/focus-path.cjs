const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const ctx = await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const origin = process.env.ORIGIN || 'http://127.0.0.1:48762';
    ctx.setDefaultTimeout(5000);
    const errors = [];
    ctx.on('page', tab => tab.on('pageerror', error => errors.push(error.message)));
    let p = await ctx.newPage();
    const el = q => p.locator(q).first();
    const tap = q => el(q).tap();
    const tool = name => tap('[data-tool='+name+']:visible');
    const act = name => tap('[data-act='+name+']:visible');
    await p.goto(origin);
    await tap('.truck');
    for(const area of ['강서구','양천구']){
      await p.locator('[data-act=manualAddress]:visible').first().tap();
      await p.locator('#manual').fill(area); await p.locator('[data-act=useManual]').tap();
      await p.locator('[data-act=continueVanAddress]').tap();
    }
    await tap('[data-value=vehicle]');
    await addCargo(p,'냉장고');
    assert.equal(await p.locator('.service-list').count(),0);
    await p.close();
    p = await ctx.newPage();
    await p.goto(origin);
    await tool('recent');
    await el('.cargo-picker').waitFor();
    await act('cargoDone');
    await el('#dateValue').waitFor();
    await p.goBack();
    await el('.cargo-picker').waitFor();
    await tool('more');
    await tool('pauseMenu');
    await act('pause');
    await act('resume');
    await el('.cargo-picker').waitFor();
    const other = await browser.newContext({viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    other.setDefaultTimeout(5000);
    p = await other.newPage();
    await p.goto(origin);
    await tap('[data-value="11~20평"]');
    await tap('.compare-choice');
    await tap('[data-staff="필요해요"]');
    await el('#dateValue').waitFor();
    await p.goBack();
    await el('.scope-options').waitFor();
    await tap('[data-value="포장이사"]');
    assert.match(await el('.dock-open').getAttribute('aria-label'),/주방·옷 포장과 새집 정리 포함/);
    await p.goBack();
    await el('.scope-options').waitFor();
    assert.deepEqual(errors,[]);
    console.log('cargo resume, helper history, pause and comparison history PASS');
  } finally { await browser.close(); }
})();
