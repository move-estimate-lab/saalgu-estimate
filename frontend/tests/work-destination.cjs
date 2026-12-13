const assert = require('node:assert/strict');
const { exercise } = require('./support/estimate-session.cjs');

exercise(
  'work-destination',
  async ({ page, viewport, shot, tap, at, act, press, packing, openCargo, finishCargo }) => {
    await packing();
    await openCargo();
    for (const [name, ...choices] of [
      ['세탁기', '워시타워'],
      ['책상', '기본 책상', '160cm'],
      ['침대', '일반침대', '퀸'],
      ['냉장고', '양문형냉장고', '4도어'],
      ['책상', '기본 책상', '140cm'],
      ['책상', '기본 책상', '180cm'],
    ]) {
      await tap('[data-item-icon=' + name + ']');
      for (const choice of choices) await press(choice);
      await press('담기');
      await page.locator('#choiceSheet').waitFor({ state: 'hidden' });
    }
    await finishCargo();
    await act('chooseWork');

    const panel = at('#quoteTools');
    const body = panel.locator('.panel-body');
    const footer = panel.locator('.panel-footer button.go');
    const start = panel.locator('[data-work-stop=origin]');
    const end = panel.locator('[data-work-stop=destination]');
    const rows = end.getByRole('group');
    const confirm = panel.getByRole('button', { name: '작업 선택 완료' });
    const radio = (section, name) => section.getByRole('radio', { name, exact: true }).first();
    // Playwright locator actions can auto-scroll to hidden controls. Tap only a point
    // inside the visible label or button, and check it isn't covered by the footer.
    async function touch(control) {
      const point = await control.evaluate((e) => {
        const rect = e.getBoundingClientRect();
        const x = rect.left + rect.width / 2,
          y = rect.top + rect.height / 2;
        return e.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
      });
      assert(point, 'expected visible tap target');
      await page.touchscreen.tap(point.x, point.y);
    }
    const bottom = async (el) => {
      const box = await el.boundingBox();
      return box.y + box.height;
    };
    await rows.first().waitFor();
    await page.waitForTimeout(300);
    assert.equal(await start.getByRole('group').count(), 6);
    assert.equal(await rows.count(), 3);
    const below = (await bottom(rows.last())) > (await bottom(body)) + 1;
    if (viewport.width <= 390 && viewport.height <= 800) assert(below);
    await touch(radio(start, '분해 요청').locator('..'));
    assert(await radio(start, '분해 요청').isChecked());
    await shot('origin');
    assert.equal(await body.evaluate((el) => el.scrollTop), 0);
    if (below) {
      assert.equal(await confirm.count(), 0);
      assert.match(await footer.innerText(), /도착지 설치·조립 보기/);
      const depth = await page.evaluate(() => history.length);
      await panel.evaluate((dialog) => {
        const positions = [];
        let frame;
        function sample() {
          positions.push(
            ['.panel-head', '.panel-footer', '.panel-footer button.go'].map(
              (selector) => dialog.querySelector(selector).getBoundingClientRect().top,
            ),
          );
          frame = requestAnimationFrame(sample);
        }
        sample();
        window.stopRecordingWork = () => {
          cancelAnimationFrame(frame);
          return positions[0].map((y, i) => Math.max(...positions.map((pos) => Math.abs(y - pos[i]))));
        };
      });
      await touch(footer);
      await confirm.waitFor();
      await page.waitForTimeout(250);
      const shifts = await page.evaluate(() => window.stopRecordingWork());
      assert(
        shifts.every((px) => px <= 1),
        'panel shifted ' + shifts,
      );
      console.log('Header, footer, action displacement', shifts);
      assert.equal(await page.evaluate(() => history.length), depth);
      assert(await end.locator('h3').evaluate((heading) => heading === document.activeElement));
      assert.equal(await end.locator('input:checked').count(), 0);
      assert(await radio(start, '분해 요청').isChecked());
    } else {
      assert(await confirm.isVisible());
      // Resizing a panel at the top can hide the destination before any interaction there.
      await page.setViewportSize({ width: 320, height: 480 });
      await panel.getByRole('button', { name: '도착지 설치·조립 보기' }).waitFor();
      await page.setViewportSize(viewport);
      await confirm.waitFor();
    }
    await shot('destination');
    const scroll = await body.evaluate((el) => el.scrollTop);
    await touch(radio(end, '설치 요청').locator('..'));
    await touch(radio(end, '조립 요청').locator('..'));
    await shot('selected');
    assert.equal(await end.locator('input:checked').count(), 2);
    assert.equal(await body.evaluate((el) => el.scrollTop), scroll);
    await touch(footer);
    const reply = at('[data-chat-reply=itemWork]');
    await reply.waitFor();
    const answer = await reply.innerText();
    assert.match(answer, /출발지 · 분해 요청 1개[\s\S]*도착지 · 설치 요청 1개, 조립 요청 1개/);
    await reply.scrollIntoViewIfNeeded();
    await shot('reply');

    await page.goBack();
    await act('chooseWork');
    await rows.first().waitFor();
    assert(await radio(start, '분해 요청').isChecked());
    assert(await radio(end, '설치 요청').isChecked());
    assert(await radio(end, '조립 요청').isChecked());
    assert.equal(await rows.last().locator('input:checked').count(), 0);
    // If the user has already scrolled there, no second visit or answer is required.
    await body.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await confirm.waitFor();
    await page.waitForTimeout(260);
    await touch(radio(end, '필요 없음').locator('..'));
    assert(await radio(end, '필요 없음').isChecked());
    await page.goBack();
    await panel.waitFor({ state: 'hidden' });
    await act('keepWork');
    await reply.waitFor();
    assert.equal(await reply.innerText(), answer);
    await page.reload();
    assert.equal(await reply.innerText(), answer);
  },
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
