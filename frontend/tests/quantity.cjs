const {addFromList} = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const pw = require(process.env.PW || 'playwright');
(async () => {
  const browser = await (process.env.WK ? pw.webkit : pw.chromium).launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true });
    p.setDefaultTimeout(5000);
    const el = (selector) => p.locator(selector).first();
    const tap = (selector) => el(selector).tap();
    const tool = (name) => tap('[data-tool=' + name + ']');
    await p.goto(process.env.ORIGIN || 'http://127.0.0.1:48762');
    await tap('[data-act=unknown]');
    await tool('more');
    await tool('inventory');
    await tap('.photo-access > summary');
    // Measure the upload error separately from the intentional expansion.
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await el('.photo-access[open]:not([data-fold-motion])').waitFor();
    const quickTop = (await el('.quick-items').boundingBox()).y;
    await el('#photoInput').setInputFiles({ name: 'invalid.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('invalid') });
    await p.getByText(/사진을 읽지 못했어요/).waitFor();
    assert(Math.abs((await el('.quick-items').boundingBox()).y - quickTop) <= 2);
    await tap('.photo-access > summary');
    await addFromList(p,'상자');
    const count = el('.item-count');
    await count.fill('200');
    await tool('confirmItems');
    assert(await count.isVisible());
    assert(await count.evaluate((e) => !e.validity.valid));
    await count.fill('42');
    assert(await count.evaluate((e) => e.validity.valid));
    assert(await el('#quoteTools').evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await tool('confirmItems');
    await tool('more');
    await tool('inventory');
    assert.equal(await count.inputValue(), '42');
    await tool('minus');
    assert.equal(await count.inputValue(), '41');
    console.log('quantity validation, persistence and stepper OK');
  } finally {
    await browser.close();
  }
})();
