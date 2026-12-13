// Synthetic storage, network and clipboard failures must leave a visible retry path.
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
const pw = require(PW || 'playwright');
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({ executablePath: WK || CHROME });
  try {
    for (const [width, height] of [
      [320, 480],
      [390, 844],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: true,
        isMobile: true,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      page.setDefaultTimeout(4000);
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(ORIGIN).origin) return route.abort();
        if (url.pathname === '/api/link') return route.fulfill({ status: 503, json: {} });
        return route.continue();
      });
      await page.addInitScript(() => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (window.full && key === 'saalgu.plans.1') throw Error('Simulated storage failure');
          return write.call(this, key, value);
        };
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            async writeText() {
              if (!window.allowCopy) throw Error('Simulated clipboard failure');
            },
          },
        });
      });
      const el = (selector) => page.locator(selector + ':visible').first();
      const action = (name) => el('#quoteTools [data-tool=' + name + ']');
      const visible = async (target) => {
        await target.waitFor();
        assert(
          await target.evaluate((node) => {
            const r = node.getBoundingClientRect();
            const header = node.closest('dialog')?.querySelector('.tool-head');
            return (
              r.top >= (header?.getBoundingClientRect().bottom || 0) - 1 &&
              r.bottom <= innerHeight + 1 &&
              node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            );
          }),
          await target.innerText(),
        );
      };
      const fail = async (name, message) => {
        const button = action(name);
        await button.evaluate((node) => node.scrollIntoView({ block: 'center' }));
        const start = (await button.boundingBox()).y;
        await button.tap();
        await visible(el(message));
        await visible(button);
        assert(Math.abs((await button.boundingBox()).y - start) <= 2, name + ' moved');
      };
      await page.goto(ORIGIN);
      await el('[data-value="11~20평"]').tap();
      await el('main [data-tool=compare]').tap();
      await el('.packing-rate').tap();
      await visible(el('.dock-amount'));
      await el('.dock-open').tap();
      await page.evaluate(() => (window.full = true));
      await fail('savePlan', '#quoteTools [role=alert]:not(:empty)');
      await page.evaluate(() => (window.full = false));
      await action('savePlan').tap();
      await el('.share-links summary').tap();
      await action('makeLink').tap();
      await fail('publishLink', '#quoteTools [role=alert]:not(:empty)');
      assert(await action('publishLink').evaluate((node) => document.activeElement === node));
      await action('quote').tap();
      assert(await action('savedLibrary').evaluate((node) => document.activeElement === node));
      await action('savedLibrary').tap();
      await page.evaluate(() => (window.full = true));
      await fail('restore', '#quoteTools [role=alert]:not(:empty)');
      await page.goBack();
      await page.locator('#quoteTools').waitFor({ state: 'hidden' });
      await visible(el('.dock-open'));
      await el('.dock-open').tap();
      await action('savedLibrary').tap();
      await page.evaluate(() => (window.full = false));
      await action('restore').tap();
      await page.waitForSelector('#dateQuestion h2:focus');
      await el('.date-undecided').tap();
      await el('.address-search-trigger').tap();
      const input = el('.address-query input');
      await input.tap();
      for (const nextHeight of [256, height]) {
        await page.setViewportSize({ width, height: nextHeight });
        await page.waitForFunction(() => {
          const field = document.querySelector('.address-query input');
          const dock = document.querySelector('.quote-dock').getBoundingClientRect();
          return (
            document.activeElement === field &&
            field.getBoundingClientRect().bottom <= Math.min(innerHeight, dock.top) + 1
          );
        });
        await visible(input);
      }
      await visible(el('.dock-amount'));
      console.log(width, 'PASS plan retry, back, focus and viewport recovery');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
