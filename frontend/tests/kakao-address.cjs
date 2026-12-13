// Supply a provider result through the normal postcode dialog for deterministic building-history scenarios.
async function installTestPostcode(page) {
  const sdk = '**/postcode.v2.js';
  const fixture = route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.kakao = {Postcode: class {
      constructor(options) { this.options = options; }
      embed(box, { q }) {
        const input = document.createElement('input');
        input.value = q;
        input.oninput = () => this.options.onsearch({ q: input.value, count: 1 });
        const row = document.createElement('button');
        row.textContent = '살구아파트';
        row.onclick = () => this.options.oncomplete({roadAddress:'살구아파트', buildingCode:'demo', buildingName:'살구아파트', apartment:'Y'});
        box.replaceChildren(input, row);
      }
    }};`,
  });
  await page.route(sdk, fixture);
  return () => page.unroute(sdk, fixture);
}

async function selectTestApartment(page, panel) {
  const uninstall = await installTestPostcode(page);
  try {
    const root = panel || page;
    await root.locator('.address-search-trigger').click();
    await root.frameLocator(panel ? 'iframe' : '#inlineSearch').getByRole('button',{name:'살구아파트'}).click();
    if (panel) await panel.locator('dialog[open]').waitFor({state:'hidden'});
    else await page.locator('[data-unit-address]').waitFor();
  } finally {
    await uninstall();
  }
}
module.exports = {installTestPostcode, selectTestApartment};
