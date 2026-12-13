const {monthOnCalendar} = require('./calendar-field.cjs');
const pw = require(process.env.PW || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    for (const width of [320, 360, 390]) {
      const p = await browser.newPage({
        viewport: { width, height: width === 320 ? 640 : 780 },
        isMobile: true, hasTouch: true, reducedMotion: 'reduce',
      });
      p.setDefaultTimeout(5000);
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      const l = q => p.locator(q).first();
      const tap = q => l(q).tap();
      const act = name => tap('[data-act=' + name + ']:visible');
      const tool = name => tap('#quoteTools [data-tool=' + name + ']');
      const shot = async name => {
        await p.waitForTimeout(280);
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + width + name + '.png', scale: 'css' });
      };
      await p.goto(process.env.ORIGIN || 'http://127.0.0.1:48762');
      await tap('[data-value="11~20평"]');
      await tap('[data-value="포장이사"]');
      await l('#dateValue').waitFor();
      assert.equal(await p.locator('#dateQuestion [data-tool=calendar],#dateQuestion input[type=date]').count(), 1);
      await shot('schedule');
      await tap('#dateValue');
      await tool('jumpPeriod');
      await l('#periodForm input').waitFor();
      assert.equal(await l('.calendar').isVisible(), false);
      await tool('showCalendar');
      await l('.calendar').waitFor();
      const day = l('.calendar button:not(:disabled) small');
      assert(!(await day.isVisible()));
      await tool('toggleDayRates');
      assert(await day.isVisible());
      assert((await day.innerText()).includes('~'));
      await shot('rates');
      await tool('toggleDayRates');
      assert(!(await day.isVisible()));
      const tabSizes = await p.locator('.schedule-options [aria-pressed]').evaluateAll(nodes =>
        nodes.map(el => [el.offsetWidth,el.offsetHeight]));
      assert.equal(tabSizes.length,2);
      assert(tabSizes.every(([w,h]) => Math.abs(w-tabSizes[0][0]) <= 1 && h === tabSizes[0][1]));
      await shot('calendar');
      await tool('jumpPeriod');
      await tool('monthOnly');
      const month = await l('#periodForm input').inputValue();
      await tap('button[form=periodForm]');
      await l('.address-entry').waitFor();
      await p.goBack();
      await l('#dateValue').waitFor();
      assert((await l('#dateValue').innerText()).includes(month));
      await tap('#dateValue');
      await tap('.calendar button:not(:disabled)');
      await tool('applyDay');
      await l('.address-entry').waitFor();
      if (!await l('[data-act=edit1]').isVisible()) await tap('.trip-recap > summary');
      await act('edit1');
      const exact = await l('#dateValue').innerText();
      assert.match(exact, /년 .*월 .*일/);
      await tap('#dateValue');
      await tool('jumpPeriod');
      assert.equal(await l('#periodForm input').inputValue(), month);
      assert.equal(await p.locator('#quoteTools [data-tool=unknownDay]').count(), 0);
      await tool('close');
      await act('deferDate');
      await l('.date-undecided[aria-pressed=true]').waitFor();
      await act('back');
      await l('.address-entry').waitFor();
      if (!await l('[data-act=edit1]').isVisible()) await tap('.trip-recap > summary');
      await act('edit1');
      assert.equal(await l('#dateValue').innerText(), exact);
      await act('deferDate');
      await act('next');
      await l('.address-entry').waitFor();
      await p.reload();
      if (!await l('[data-act=edit1]').isVisible()) await tap('.trip-recap > summary');
      await act('edit1');
      assert.equal(await l('.date-undecided').getAttribute('aria-pressed'), 'true');
      await tap('#dateValue');
      await monthOnCalendar(p, '2035-03');
      let applyTop;
      for (const [day, reason] of [
        ['19', /날짜 할증 없음/],
        ['24', /주말 할증 8만 원 포함/],
        ['26', /26일 이후 할증 5만 원 포함/],
        ['31', /주말.*26일 이후 할증 13만 원 포함/],
      ]) {
        await tap('.calendar [data-value="2035-03-' + day + '"]');
        assert.match(await l('.date-preview').innerText(), reason);
        const apply = await l('[data-tool=applyDay]').boundingBox();
        applyTop ??= apply.y;
        assert(Math.abs(apply.y - applyTop) <= 2, 'changing the day moved the confirmation');
        assert(apply.y >= 0 && apply.y + apply.height <= p.viewportSize().height, 'date action clipped');
        assert(await l('[data-tool=applyDay]').evaluate(el=>{
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }), 'confirmation cannot be tapped');
      }
      assert.deepEqual(errors, []);
      console.log(width, 'calendar, flexible month, edit cancellation and saved deferral PASS');
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
