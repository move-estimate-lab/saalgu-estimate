// Run against a local Vite development server backed by a disposable API.
// Normal browser journeys cover discovery. This also exercises registered compatibility screens.
const assert = require('node:assert/strict');
const { PW, WK, CHROME, DEV_ORIGIN } = process.env;
const origin = new URL(DEV_ORIGIN);
assert(['127.0.0.1', 'localhost'].includes(origin.hostname));

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const van of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 760 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(6500);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort(),
      );
      await page.goto(origin.origin);
      await page.locator('.sizes button').first().waitFor();
      const registry = await page.evaluate(async (van) => {
        const { canVisitVan, vanSteps } = await import('/src/features/navigation/model/van-stages.js');
        const { enterVanStep } = await import('/src/features/navigation/van-navigation.js');
        const { vanFlowState } = await import('/src/features/navigation/model/van-position.js');
        const { stage } = await import('/src/features/navigation/model/stages.ts');
        const { d } = await import('/src/features/estimate/model/draft.js');
        const { questionFlow } = await import('/src/features/navigation/model/question-flow.js');
        const { draw } = await import('/src/app/render.tsx');
        const { estimate } = await import('/src/entities/quote/preview.ts');
        const { openSheet } = await import('/src/app/page-sheets.js');
        const { openTools } = await import('/src/app/tool-panels.js');
        const { estimateSheets } = await import('/src/app/estimate-sheets.tsx');
        const { estimateToolPanels } = await import('/src/app/estimate-tool-panels.tsx');
        const { savePlan } = await import('/src/features/draft/plan-library.js');
        const { issuedShare } = await import('/src/features/library/model/issued-link.js');
        Object.assign(d, {
          size: van ? '용달(작은 짐)' : '11~20평',
          type: van ? '일반이사' : '포장이사',
          staff: '필요해요',
          dateDeferred: true,
          a0: '서울 강남구',
          a1: '서울 마포구',
          f0: '2',
          f1: '3',
          way0: '계단',
          way1: '계단',
          name: '가상 고객',
          phone: '01000000000',
          helpers0: '1명',
          helpers1: '1명',
          inventory: [{ name: '책상', count: 1 }],
        });
        const saved = savePlan(d);
        d.receipt = 'test000001';
        d.time = new Date().toISOString();
        d.quote = estimate(d);
        window.probe = {
          vanQuestion(question) {
            enterVanStep(question);
            draw(false);
          },
          stage(step) {
            vanFlowState.step = '';
            questionFlow.step = step;
            draw(false);
          },
          open(kind, key) {
            if (kind === 'sheet') return openSheet(key);
            const args = {
              confirmRestore: saved.id,
              side: saved.id,
              makeLink: 'family',
              guide: 'start',
            };
            if (key === 'link') issuedShare.lastLink = { token: 'test-link', pin: '123456' };
            openTools(key, args[key] || '');
          },
          address: () => d.a0,
        };
        return {
          stages: Object.values(stage),
          vanQuestions: Object.entries(vanSteps)
            .filter(([name]) => canVisitVan(d, name))
            .map(([name, question]) => ({ name, stage: question.page })),
          origin: stage.origin,
          panels: {
            // Commands handled by the conversation before the generic sheet registry.
            sheet: [
              ...Object.keys(estimateSheets),
              'editService', 'revisedate', 'editStorageTiming', 'storagePlan',
              ...[0, 1].flatMap(i => ['editStreet', 'editFloor', 'editRouteStop', 'transport', 'carryDetails']
                .map(command => command + i)),
            ],
            tool: Object.keys(estimateToolPanels),
          },
        };
      }, van);
      for (const step of registry.stages) {
        await page.evaluate((step) => window.probe.stage(step), step);
        const body = page.locator('main[data-step="' + step + '"]');
        assert((await body.innerText()).trim().length > 0, 'empty stage ' + step);
      }
      for (const question of registry.vanQuestions) {
        await page.evaluate((name) => window.probe.vanQuestion(name), question.name);
        const body = page.locator('main[data-step="' + question.stage + '"]');
        assert((await body.innerText()).trim().length > 0, 'empty van question ' + question.name);
      }
      await page.evaluate((step) => window.probe.stage(step), registry.origin);
      for (const [kind, keys] of Object.entries(registry.panels)) {
        for (const key of keys) {
          await page.evaluate(([kind, key]) => window.probe.open(kind, key), [kind, key]);
          const panel = page.locator(
            'dialog[open][data-' + (kind === 'tool' ? 'page' : 'sheet') + '="' + key + '"]',
          );
          await panel.waitFor();
          assert((await panel.innerText()).trim().length > 0, kind + ' ' + key);
          assert(
            await panel.evaluate(
              (el) => el.querySelector('.panel-head') && !!el.querySelector('.panel-body'),
            ),
            key,
          );
          await panel.press('Escape');
          await panel.waitFor({ state: 'hidden' });
          assert.equal(await page.evaluate(() => window.probe.address()), '서울 강남구');
          assert(
            await page.locator('main[data-step="' + registry.origin + '"]').isVisible(),
            kind + ' ' + key + ' return',
          );
        }
      }
      assert.deepEqual(errors, []);
      console.log(
        (van ? '용달' : '포장이사') +
          ' ' +
          registry.stages.length +
          ' stages, ' +
          registry.vanQuestions.length +
          ' van questions, ' +
          registry.panels.sheet.length +
          ' sheets, ' +
          registry.panels.tool.length +
          ' tools',
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
