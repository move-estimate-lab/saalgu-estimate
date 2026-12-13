const {addCargo} = require('./add-cargo.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  pw = require(process.env.PW || 'playwright');
const { WK, CHROME, ORIGIN, SHOTS } = process.env;
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const [width, height] of [
      [320, 640],
      [375, 667],
      [390, 844],
      [430, 932],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        locale: 'ko-KR',
        reducedMotion: 'reduce',
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      const el = (s) => p.locator(s + ':visible').first(),
        tap = (s) => el(s).tap(),
        t = (k) => tap('#quoteTools [data-tool=' + k + ']'),
        v = (k) => tap('[data-value="' + k + '"]');
      const snap = async (name) => {
        await p.waitForTimeout(180);
        const ok = await p.evaluate(() =>
          [document.documentElement, document.querySelector('#quoteTools')].every(
            (node) => node.scrollWidth <= node.clientWidth + 1,
          ),
        );
        assert(ok, width + name);
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          await p.screenshot({ path: SHOTS + '/' + width + name + '.png' });
        }
      };
      await p.goto(ORIGIN);
      await v('11~20평');
      await v('포장이사');
      await tap('.dock-open');
      await snap('cost');
      await tap('.cost-pending summary');
      await tap('.calculation-rules summary');
      await el('.cost-edit[data-tool=inventory]').scrollIntoViewIfNeeded();
      const top = () => el('#quoteTools .tool-body').evaluate((e) => e.scrollTop),
        start = await top();
      await t('inventory');
      await t('quote');
      assert(Math.abs((await top()) - start) < 3, 'return scroll');
      assert.equal(await p.locator('.cost-panel details[open]').count(), 2);
      assert.equal(await p.evaluate(() => document.activeElement.dataset.tool), 'inventory');
      await t('compare');
      await snap('compare');
      const ends = await p
        .locator('.service-compare .charge strong')
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().right));
      assert(Math.max(...ends) - Math.min(...ends) < 1, JSON.stringify(ends));
      await t('quote');
      await t('savePlan');
      await snap('saved');
      await t('quote');
      await t('savedLibrary');
      await el('.saved-item').waitFor();
      await t('quote');
      await t('exportQuote');
      await el('.share-pdf').waitFor();
      await t('quote');
      await t('savedLibrary');
      await tap('.share-links summary');
      await snap('links');
      await p.close();
      assert.deepEqual(errors, []);
      const vpage = await browser.newPage({
        viewport: { width, height },
        isMobile: true,
        hasTouch: true,
        locale: 'ko-KR',
        reducedMotion: 'reduce',
      });
      vpage.setDefaultTimeout(4500);
      vpage.on('pageerror', (e) => errors.push(e.message));
      const loc = (q) => vpage.locator(q + ':visible').first(),
        click = (q) => loc(q).tap(),
        tool = (k) => click('#quoteTools [data-tool=' + k + ']');
      await vpage.goto(ORIGIN);
      await click('.truck');
      await click('.dock-open');
      await loc('[data-help]').waitFor();
      await click('[data-help="없음"]');
      assert.match(await loc('.matched-rate').innerText(), /25~34/);
      await tool('refineCompare');
      await click('.photo-access summary');
      await loc('.photo-input').waitFor();
      await click('.photo-access summary');
      await addCargo(vpage,'냉장고');
      const photo = await loc('.photo-access summary').boundingBox(),
        memo = await loc('[data-cargo-draft]').boundingBox(),
        footer = await loc('.inventory-total').boundingBox();
      assert(photo.y > 0 && memo.y + memo.height <= footer.y + 1, JSON.stringify({ photo, memo, footer }));
      await tool('confirmItems');
      await click('.matched-detail>summary');
      await vpage.waitForTimeout(250);
      assert.match(await loc('.matched-detail').innerText(), /냉장고 1개 취급/);
      const header = await loc('.tool-head').boundingBox(),
        rate = await loc('.matched-detail summary').boundingBox();
      assert(rate.y >= header.y + header.height - 1, JSON.stringify({ header, rate }));
      if (SHOTS) await vpage.screenshot({ path: SHOTS + '/' + width + 'opened.png' });
      const editItems = loc('[data-tool=refineCompare]');
      await editItems.evaluate(el => el.scrollIntoView({block:'center'}));
      for (const finish of ['close','confirmItems']) {
        const before = (await editItems.boundingBox()).y;
        await tool('refineCompare');
        await addCargo(vpage,'세탁기');
        await tool(finish);
        assert(await loc('.matched-detail').evaluate(el => el.open));
        assert(Math.abs((await editItems.boundingBox()).y - before) <= 2, 'inventory return moved the edit action');
      }
      await vpage.close();
      assert.deepEqual(errors, []);
      console.log(width, 'PASS');
    }
  } finally {
    await browser.close();
  }
})();
