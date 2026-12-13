const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Render each panel with a shared sample estimate. Journey tests cover the
// navigation paths. Here we check the scroll boundaries at both ends.
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN } = process.env;
const sheets = ['size', 'manualAddress', 'search', 'block', 'unit0', 'unit1', 'dial', 'exit', 'call'];
const actions = new Set([
  'selected',
  'period',
  'inventory',
  'side',
  'confirmRestore',
  'makeLink',
  'family',
  'link',
  'manualAddress',
  'search',
  'block',
  'unit0',
  'unit1',
  'dial',
  'exit',
  'call',
  'confirm',
]);

async function open(page, name) {
  await page.evaluate(
    ({ name, sheets }) => {
      for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
      overlay = '';
      if (name === 'confirm') return void confirmChange('초기화할까요?', '작성한 내용이 지워져요.', '초기화');
      if (sheets.includes(name)) {
        if (name === 'call') resumeCall();
        renderSheet(name);
        return;
      }
      if (name === 'side') savePlan(d);
      if (name === 'link') lastLink = { token: 'sample', pin: '000000' };
      const options = {
        period: ['calendar', 'period'],
        selected: ['calendar'],
        guide: ['guide', 'start'],
        family: ['makeLink', 'family'],
        makeLink: ['makeLink', 'resume'],
        side: ['side', savedPlans()[0]?.id],
        confirmRestore: ['confirmRestore', savedPlans()[0]?.id],
      };
      const [panel,value] = options[name] || [name];
      openTools(panel,value,null,{});
    },
    { name, sheets },
  );
  if (name === 'selected') await page.locator('[data-tool=day]:not([disabled])').first().click();
  if (['call', 'dial', 'search'].includes(name))
    await page
      .locator('dialog[open] details')
      .first()
      .evaluate((e) => (e.open = true));
}

function measure(compactInventory) {
  const dialog = document.querySelector('dialog[open]');
  const head = dialog.querySelector('.panel-head');
  const foot = dialog.querySelector('.panel-footer');
  const bodies = [...dialog.querySelectorAll('.panel-body')].filter((e) =>
    ['auto', 'scroll'].includes(getComputedStyle(e).overflowY),
  );
  const body = bodies[0];
  const box = (e) => e.getBoundingClientRect();
  body.scrollTop = 0;
  const top = box(head).top;
  const close = head.querySelector('.sheet-close, .panel-close');
  let balanced = true;
  if (close) {
    const divider = parseFloat(getComputedStyle(head).borderBottomWidth);
    const above = box(close).top - box(dialog).top;
    const below = box(head).bottom - divider - box(close).bottom;
    balanced = divider > 0 && above >= 6 && Math.abs(above - below) <= 1 &&
      Math.abs(box(head).width - dialog.clientWidth) <= 1 && box(close).height >= 44;
  }
  const pinned = compactInventory ? null : foot;
  const bottom = pinned ? box(foot).top : box(dialog).bottom;
  body.scrollTop = body.scrollHeight;
  dialog.scrollTop = dialog.scrollHeight;
  return {
    balanced,
    bodies: bodies.length,
    footer: !!foot && !!foot.offsetHeight,
    fixed:
      box(head).top === top &&
      (pinned ? box(pinned).top === bottom : !foot || box(foot).bottom <= box(body).bottom + 1),
    separate: box(body).top >= box(head).bottom - 1 && box(body).bottom <= bottom + 1,
    readable: body.clientHeight > 0 && body.scrollWidth <= body.clientWidth + 1,
    overflow: dialog.scrollTop + Math.max(0, dialog.scrollWidth - dialog.clientWidth),
  };
}
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(6000);
    await p.route('**/*', (r) =>
      r
        .request()
        .url()
        .startsWith(ORIGIN + '/')
        ? r.continue()
        : r.abort(),
    );
    await p.goto(ORIGIN);
    const tap = (q) =>
      p
        .locator(q + ':visible')
        .first()
        .tap();
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await tap('[data-act=deferDate]');
    await tap('[data-act=manualAddress]');
    await p.locator('#manual').fill('서울 역삼동'); await tap('[data-act=useManual]');
    await openManualFloor(p);
    await p.locator('#floorValue').fill('4');
    await tap('[data-act=showCarry]');
    await tap('[data-act=unsureTransport]');
    await continueCarryDetails(p);
    await tap('[data-act=pending]');
    await p.locator('#reviewPrice').waitFor();
    for (const name of [
      'selected',
      'period',
      'more',
      'storageScope',
      'quote',
      'distance',
      'compare',
      'guide',
      'roles',
      'calendar',
      'inventory',
      'library',
      'side',
      'confirmRestore',
      'makeLink',
      'family',
      'link',
      ...sheets,
      'confirm',
    ]) {
      await open(p, name);
      for (const [width, height] of [
        [320, 280],
        [320, 390],
        [360, 740],
        [390, 844],
        [430, 932],
      ]) {
        await p.setViewportSize({ width, height });
        const result = await p.evaluate(measure, name === 'inventory' && height === 280);
        assert.deepEqual(
          result,
          { balanced: true, bodies: 1, footer: actions.has(name), fixed: true, separate: true, readable: true, overflow: 0 },
          name + ' ' + width + ' ' + JSON.stringify(result),
        );
      }
    }
  } finally {
    await browser.close();
  }
})();
