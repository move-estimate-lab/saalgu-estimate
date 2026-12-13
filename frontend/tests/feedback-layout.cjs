const {selectTestApartment} = require('./kakao-address.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
const assert = require('node:assert/strict'),
  fs = require('fs'),
  pw = require(process.env.PW || 'playwright'),
  origin = process.env.ORIGIN || 'http://127.0.0.1:48762',
  out = process.env.SHOTS;
if (out) fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    await Promise.all(
      [320, 360, 390].flatMap((w) =>
        ['call', 'final']
          .map(async (mode) => {
            const h = { 320: 640, 360: 740, 390: 844 }[w],
              p = await b.newPage({
                viewport: { width: w, height: h },
                isMobile: true,
                hasTouch: true,
                reducedMotion: 'reduce',
                serviceWorkers: 'block',
              });
            p.setDefaultTimeout(4000);
            await p.route('**/*', (r) =>
              new URL(r.request().url()).origin === new URL(origin).origin && r.request().method() === 'GET'
                ? r.continue()
                : r.abort(),
            );
            const l = (q) => p.locator(q + ':visible').first(),
              t = (q) => l(q).tap(),
              a = (x) => t('[data-act=' + x + ']'),
              f = (q, x) => l(q).fill(x),
              name = '[data-person=name]',
              phone = '[data-person=phone]',
              code = '[data-code]',
              req = '[data-required]',
              dock = '.dock-step button';
            const frames = {};
            async function snap(n) {
              await p.waitForTimeout(300);
              const data = await p.evaluate(() => {
                const d = document.querySelector('dialog[open]'),
                  root = d || document.querySelector('.contact-sheet'),
                  s = d ? d.querySelector(".sheet-body").scrollTop : scrollY;
                const fields = {};
                const baselines = {};
                for (const input of root.querySelectorAll('[data-person]')) {
                  // Read the actual caption without inserting a grid item or scrolling the focused input.
                  const label = input.closest('label');
                  const caption = [...label.childNodes].find(node =>
                    node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
                  );
                  if (!caption) throw Error('Missing visible contact caption');
                  const range = document.createRange();
                  range.selectNodeContents(caption);
                  baselines[input.dataset.person] = range.getBoundingClientRect().bottom;
                }
                for (const e of root.querySelectorAll(
                  '[data-person],[data-call=contactTime],[data-required],[data-consent],[data-code],[data-act=verify],.field-issue,.review-options>summary,.call-options>summary,[data-act=request],.required-head label',
                )) {
                  const r = e.getBoundingClientRect();
                  if (!e.checkVisibility() || !r.height) continue;
                  const k =
                    e.dataset.person ||
                    e.dataset.call ||
                    e.dataset.consent ||
                    e.dataset.act ||
                    (e.hasAttribute('data-required')
                      ? 'master'
                      : e.hasAttribute('data-code')
                        ? 'code'
                        : e.innerText.slice(0, 12));
                  const range = document.createRange();
                  range.selectNodeContents(e);
                  const tr = range.getBoundingClientRect();
                  fields[k] = {
                    x: r.x,
                    y: r.y,
                    doc: r.y + s,
                    h: r.height,
                    text: tr.height ? tr.top + s : null,
                    visible: [r.top + 1, r.bottom - 1].every((y) =>
                      e.contains(document.elementFromPoint(r.left + r.width / 2, y)),
                    ),
                    focus: e === document.activeElement,
                  };
                }
                return { s, fields, baselines };
              });
              frames[n === '04short' ? n : n.slice(0, 2)] = data;
              if (!out) return;
              const path = out + '/' + mode + w + '-' + n;
              fs.writeFileSync(path + '.json', JSON.stringify(data, null, 2));
              await p.screenshot({ path: path + '.png' });
            }
            await p.goto(origin);
            for (const x of ['11~20평', '포장이사']) await t('[data-value="' + x + '"]');
            await t('.plan-recap > summary');
            await t('.plan-recap [data-act=changeStaff]');
            await t('[data-key=staff][data-value="필요 없어요"]');
            if (mode === 'call') {
              await a('deferDate');
              await t('header [data-act=call]');
            } else {
              await t('[data-tool=calendar]');
              await p.locator('[data-tool=day]:not([disabled])').last().tap();
              await t('[data-tool=applyDay]');
              await selectTestApartment(p);
              await p.locator('[data-unit-address]').fill('101동');
              await p.locator('[data-unit-address]').press('Enter');
              await openManualFloor(p);
              await f('[data-field=f0]', '5');
              await a('showCarry');
              await a('liftRide');
              await a('manualAddress');
              await f('#manual', '가상 도착지');
              await a('useManual');
              await openManualFloor(p);
              await f('[data-field=f1]', '3');
              await a('showCarry');
              await a('stairsOnly');
              await continueCarryDetails(p);
              await t(dock);
            }
            await snap('01before');
            if (mode === 'call') await a('request');
            else {
              await f(name, '가상');
              await f(phone, '010');
              await t(dock);
            }
            await snap('02error');
            await f(name, '가상');
            await snap('03name');
            await f(phone, '010');
            await snap('04partial');
            await p.setViewportSize({ width: w, height: 390 });
            await snap('04short');
            await p.setViewportSize({ width: w, height: h });
            await p.waitForTimeout(350);
            await f(phone, '01000000000');
            await snap('05phone');
            if (mode === 'final') {
              await t(dock);
              await a('terms');
              await snap('06individual');
              await t('[data-consent=contact]');
              await snap('07partialConsent');
            }
            await t(req);
            await snap('08consent');
            await t('.' + (mode === 'call' ? 'call' : 'review') + '-options>summary');
            await t('.verify>summary');
            await t('[data-method=sms]');
            await f(code, '0000');
            await snap('09sms');
            const button = await l('[data-act=verify]').boundingBox();
            await p.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
            await snap('10wrong');
            await p.setViewportSize({ width: w, height: 390 });
            await snap('11short');
            await p.keyboard.press('Backspace');
            await snap('12edit');
            const field = (i, k) => frames[i].fields[k];
            const stable = (values) =>
              assert(Math.max(...values) - Math.min(...values) < 1, JSON.stringify({ mode, w, values }));
            for (const frame of Object.values(frames)) stable(Object.values(frame.baselines));
            for (const key of ['name', 'phone', 'master', ...(mode === 'call' ? ['request'] : [])])
              stable(['01', '02', '03', '04', '05'].map((n) => field(n, key)[mode === 'call' ? 'y' : 'doc']));
            for (const key of ['code', 'verify']) {
              stable(['09', '10'].map((n) => field(n, key).doc));
              assert(field('11', key).visible && field('12', key).visible, mode + w + key);
            }
            assert(field('04short', 'phone').visible, mode + w + ' short phone');
            assert(field('02', mode === 'call' ? 'name' : 'phone').focus);
            console.log(mode, w, 'stable');
            await p.close();
          })
          .map((x) =>
            x.catch((e) => {
              process.exitCode = 1;
              console.error(e);
            }),
          ),
      ),
    );
  } finally {
    await b.close();
  }
})();
