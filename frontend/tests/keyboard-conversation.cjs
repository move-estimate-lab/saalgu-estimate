// Test with the native browser's full keyboard navigation in its own context.
const { PW, WK, CHROME, ORIGIN, SHOTS, SIZES = '320x480,1440x900' } = process.env,
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
(async () => {
  const b = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  const nextKey = WK && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const size of SIZES.split(','))
      for (const van of [false, true]) {
        const [WIDTH, HEIGHT] = size.split('x');
        const p = await b.newPage({
          viewport: { width: +WIDTH, height: +HEIGHT },
          hasTouch: false,
          isMobile: false,
          serviceWorkers: 'block',
          locale: 'ko-KR',
          reducedMotion: 'reduce',
        });
        const prefix = 'keyboard-' + size + (van ? '-van' : '-pack');
        const missed = [],
          stages = [],
          errors = [];
        p.on('pageerror', (err) => errors.push(err.message));
        await p.route('**/*', (r) => {
          const u = new URL(r.request().url());
          if (u.origin !== ORIGIN) return r.abort();
          if (u.pathname.startsWith('/api/') && u.pathname !== '/api/preview') {
            errors.push(u.pathname);
            return r.abort();
          }
          return r.continue();
        });
        await p.goto(ORIGIN);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(260);
        async function shot(name) {
          if (SHOTS) await p.screenshot({ path: path.join(SHOTS, prefix + '-' + name + '.png') });
        }
        const focus = () =>
          p.evaluate(() => {
            const el = document.activeElement;
            const target = el.matches('[type=checkbox],[type=radio]') ? el.closest('label') || el : el;
            const r = target.getBoundingClientRect();
            const x = r.x + r.width / 2,
              y = r.y + r.height / 2;
            let hit = document.elementFromPoint(x, y);
            return {
              tag: el.tagName,
              label: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 54),
              top: r.top,
              bottom: r.bottom,
              hit: !!hit && (target.contains(hit) || hit === el),
              obstacle: hit?.className?.toString().slice(0, 31),
              scroll: scrollY,
            };
          });
        const step = async (name, pattern) => {
          const active = [];
          for (let i = 0; i < 52; i++) {
            if (i) {
              await p.keyboard.press(nextKey);
              await p.waitForTimeout(90);
            }
            const pos = await focus();
            if (pos.tag === 'BODY' && i > 1) break;
            if (pos.label && ['BUTTON', 'SUMMARY', 'INPUT', 'TEXTAREA', 'A'].includes(pos.tag)) {
              active.push(pos);
              if (!pos.hit) {
                await p.waitForTimeout(230);
                const settled = await focus();
                if (!settled.hit) {
                  missed.push([name, settled]);
                  if (missed.length < 7) await shot('hidden-' + missed.length);
                }
              }
              if (pattern.test(pos.label)) {
                assert(!/(예약|결제|신청|요청)하기|전화 걸기$/.test(pos.label));
                stages.push([name, i, pos.label]);
                await p.keyboard.press('Enter');
                await p.waitForTimeout(300);
                return;
              }
            }
          }
          throw Error('no keyboard path to ' + name + ' via ' + active.map((s) => s.label).join(' / '));
        };
        try {
          await step('size', van ? /^용달/ : /^11~20평/);
          if (!van) {
            await step('scope', /^포장부터/);
            await step('schedule', /^아직 미정/);
          }
          await step('origin', /^나중에 입력/);
          await step('destination', /^나중에 입력/);
          if (van) await step('vehicle', /^차량만 필요/);
          await step('items', /^짐 추가/);
          await step('desk', /^책상$/);
          await step('unknown', /잘 모르겠어요/);
          await step('done', /담기 완료$/);
          if (van) {
            await step('schedule', /^아직 미정/);
            await step('pickup', /^아직 미정/);
            await step('ride', /^따로 이동/);
          } else {
            await step('omitted', /^큰 짐은 이게/);
            await step('loose', /^없어요$/);
          }
          await shot('review');
          await step('save', /이 기기에 저장/);
          await shot('saved');
          assert.equal(
            await p.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1') || '[]').length),
            1,
          );
        } catch (e) {
          errors.push(e.message);
          await shot('error');
        }
        console.log(prefix, 'stages', stages.length, 'hidden', missed.length, 'errors', errors);
        if (SHOTS)
          fs.writeFileSync(
            path.join(SHOTS, prefix + '.json'),
            JSON.stringify({ stages, missed, errors }, null, 2),
          );
        await p.close();
        assert.deepEqual(errors, [], prefix);
        assert.deepEqual(missed, [], prefix + ' had obscured controls');
      }
  } finally {
    await b.close();
  }
})();
