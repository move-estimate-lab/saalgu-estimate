const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const width of [320, 360, 390]) {
      const height = {320:640, 360:740, 390:844}[width];
      const page = await browser.newPage({viewport:{width,height}, isMobile:true, hasTouch:true, reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(5000);
      const find = q => page.locator(q).first();
      const tap = q => find(q).tap();
      const shot = async name => {
        await page.waitForTimeout(400);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+width+name+'.png'});
      };
      await page.goto(process.env.ORIGIN || 'http://127.0.0.1:48762');
      await tap('[data-value="11~20평"]');
      await shot('work');
      for (const q of ['.compare-choice','.scope-options [data-value="일반이사"]']) {
        const box = await find(q).boundingBox();
        assert(box.y >= 0 && box.y + box.height < height);
      }
      await tap('.compare-choice');
      await shot('compare');
      const included = '#quoteTools [data-staff="필요해요"]';
      const amount = await find(included+' strong').innerText();
      await tap(included);
      await find('.dock-open').waitFor();
      assert.equal(await find('#staffChoices [aria-pressed=true]').getAttribute('data-value'), '필요해요');
      assert.equal((await find('.schedule-price b').innerText()).trim(),amount);
      assert.match(await find('.dock-open').getAttribute('aria-label'), /주방·옷 포장과 새집 정리 포함/);
      await shot('selected');
      assert(await find('#dateQuestion').isVisible());
      assert.equal(await page.getByRole('button', { name: '기존 선택 유지' }).count(), 0);
      await tap('[data-key=staff][data-value="필요 없어요"]');
      assert.notEqual((await find('.schedule-price b').innerText()).trim(),amount);
      await tap('header [data-tool=more]');
      await tap('#quoteTools [data-tool=compare]');
      await tap('#quoteTools [data-value="반포장이사"]');
      await find('.dock-open').waitFor();
      assert.match(await find('.dock-open').getAttribute('aria-label'), /새집 정리는 직접/);
      await shot('half');
      await tap('[data-act=addStorage]');
      assert.match(await page.locator('.plan-recap').textContent(), /반포장이사/);
      await shot('storageFromDate');
      await tap('[data-act=back]');
      await find('[data-act=addStorage]').waitFor();
      await tap('.plan-recap summary');
      await tap('[data-act=editService]');
      await tap('.scope-options [data-value="포장이사"]');
      // The previous kitchen choice survives a switch away from packing.
      assert.match(await find('.dock-open').getAttribute('aria-label'), /주방과 옷은 직접/);
      assert(await find('#staffChoices[data-layout=edit]').isVisible());
      await tap('[data-key=staff][data-value="필요해요"]');
      await tap('[data-act=next]');
      await find('#dateQuestion').waitFor();
      await find('.dock-open').waitFor();
      assert.match(await find('.dock-open').getAttribute('aria-label'), /주방·옷 포장과 새집 정리 포함/);
      await tap('.plan-recap summary');
      await tap('[data-act=editService]');
      await tap('.compare-choice');
      await tap('#quoteTools [data-value="단순 운송"]');
      await tap('[data-act=next]');
      await find('#dateQuestion').waitFor();
      await tap('[data-act=next]');
      await find('.address-entry').waitFor();
      assert.match(await find('.dock-open').getAttribute('aria-label'), /직접 옮기고/);
      await shot('transport');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('scope, direct comparison, cancel, edit and restoration PASS');
  } finally { await browser.close(); }
})();
