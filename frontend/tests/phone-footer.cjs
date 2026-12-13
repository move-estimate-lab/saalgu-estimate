const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  try {
    await Promise.all([[320,390],[360,740],[390,844],[430,932]].map(async ([width,height]) => {
      const p = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
      p.setDefaultTimeout(5000);
      await p.route('**/*',r=>r.request().url().startsWith(ORIGIN+'/') ? r.continue() : r.abort());
      await p.goto(ORIGIN);
      const el = q => p.locator(q+':visible').first();
      const tap = q => el(q).tap();
      const act = name => tap('[data-act='+name+']');
      async function check(name) {
        await p.locator('dialog[open]:not([data-transition])').waitFor();
        await p.waitForTimeout(120);
        if (SHOTS) await p.screenshot({path:SHOTS+'/'+width+name+'.png'});
        const result = await p.evaluate(() => {
          const d=document.querySelector('dialog[open]'), body=d.querySelector('.sheet-body');
          const footer=d.querySelector('.panel-footer'), button=footer.querySelector('button:last-child');
          const y=footer.getBoundingClientRect().top;
          body.scrollTop=body.scrollHeight;
          return {
            gap: d.getBoundingClientRect().bottom-button.getBoundingClientRect().bottom,
            shift: footer.getBoundingClientRect().top-y,
            overlap: body.getBoundingClientRect().bottom-y,
            overflow: d.scrollHeight-d.clientHeight,
          };
        });
        assert(result.gap>=0 && result.gap<=21 && !result.shift && result.overlap<=1 && result.overflow<=1,
          JSON.stringify({width,name,result}));
      }
      await act('quickDial');await check('empty');await tap('.sheet-close');
      await act('call');await check('callback');await act('callReview');await act('returnToCall');await check('return');await tap('.sheet-close');
      await tap('.truck');await act('quickDial');await check('ready');
      await act('shareDial');await el('#shareDial[aria-invalid=true]').waitFor();await check('error');
      await tap('#shareDial');await tap('.dial-summary summary');await check('expanded');
      await act('shareDial');await el('.ticket').waitFor();await check('issued');
      await act('revoke');await check('revoked');
      await p.close();
    }));
  } finally {await browser.close()}
})();
