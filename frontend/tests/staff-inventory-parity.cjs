// Use an isolated demo server. Compare the actual customer picker and a staff consultation draft.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PW, WK, CHROME, ORIGIN, STAFF_KEY, SHOTS, WIDTH, HEIGHT, STAFF_FIXTURE_ID } = process.env;

async function appearance(locator) {
  return locator.evaluate((element) => {
    const s = getComputedStyle(element);
    return [
      s.display,
      s.height,
      s.backgroundColor,
      s.color,
      s.fontSize,
      s.borderWidth,
      s.borderRadius,
      s.padding,
      s.margin,
    ];
  });
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  const page = await browser.newPage({
    viewport: { width: Number(WIDTH || 390), height: Number(HEIGHT || 844) },
    hasTouch: true, isMobile: Number(WIDTH || 390) < 800,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(5000);
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
  assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
  if (process.env.REVIEW_ONLY === '1')
    assert(STAFF_FIXTURE_ID, 'Use an isolated, preloaded demo-parity case for a no-intake check');
  if (STAFF_FIXTURE_ID) assert.match(STAFF_FIXTURE_ID, /^demo-parity-[a-z0-9-]+$/);
  const id = STAFF_FIXTURE_ID || randomUUID();
  const post = async (action, data) => {
    const response = await page.request.post(ORIGIN + '/api/' + action, {
      headers: { Origin: ORIGIN },
      data,
    });
    assert(response.ok(), action + ' ' + response.status());
    return response.json();
  };
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (
      url.pathname.startsWith('/api/') &&
      !['/api/preview', '/api/staff', '/api/answer'].includes(url.pathname)
    ) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    if (!STAFF_FIXTURE_ID)
      await post('submit', {
        id,
        record: {
          size: '11~20평',
          type: '포장이사',
          inventory: [],
          name: '테스트 고객',
          phone: '01000000000',
          consents: { contact: true, partner: true },
        },
      });
    await page.goto(ORIGIN);
    for (const selector of [
      '[data-value="11~20평"]',
      '[data-value=포장이사]',
      '[data-act=deferDate]',
      '[data-act=deferOrigin]',
      '[data-act=pending]',
    ])
      await page
        .locator(selector + ':visible')
        .first()
        .click();
    await page.locator('header [data-tool=more]').click();
    await page.locator('#quoteTools [data-tool=inventory]').click();
    let baseline;
    for (const host of ['customer', 'staff']) {
      if (host === 'staff') {
        await page.goto(ORIGIN + '/?staff');
        await page.locator('#staffLogin input').fill(key);
        await page.locator('#staffLogin button').click();
        await page.locator('[data-tool=staffDetail][data-value="' + id + '"]').click();
        await page.getByRole('button', { name: '짐 목록 수정' }).click();
      }
      const panel = page.locator(host === 'customer' ? '#quoteTools[open]' : '.case-edit-panel[open]');
      const sheet = page.locator('#choiceSheet[open]');
      const pick = (label) => sheet.getByRole('button', { name: label, exact: true }).click();
      const tileLabelsFit = await panel.locator('[data-item-icon]').evaluateAll((tiles) =>
        tiles.every((tile) => {
          const label = tile.querySelector('span:not([aria-hidden])');
          const text = document.createRange();
          text.selectNodeContents(label);
          const bounds = tile.getBoundingClientRect();
          const rects = Array.from(text.getClientRects());
          return rects.length === 1 && rects[0].left >= bounds.left && rects[0].right <= bounds.right;
        }),
      );
      assert(tileLabelsFit, '빠른 품목 이름은 타일 안에서 한 줄로 표시해야 함');
      await panel.locator('[data-item-icon="세탁기"]').click();
      await pick('규격만 입력');
      await sheet.getByRole('searchbox').fill('10kg');
      await pick('10kg');
      await sheet.getByRole('searchbox').fill('');
      const count = sheet.getByRole('spinbutton');
      await count.fill('3');
      const styles = [
        await appearance(sheet.getByRole('button', { name: '10kg', exact: true })),
        await appearance(count),
      ];
      await count.blur();
      if (SHOTS) await sheet.screenshot({ path: path.join(SHOTS, host + '-washing-machine.png') });
      await pick('담기');
      await sheet.waitFor({ state: 'hidden' });
      const qty = panel.getByLabel('세탁기 수량', { exact: true });
      styles.push(await appearance(qty));
      const field = panel.getByRole('button', { name: /^세탁기 종류와 규격,/ }).first();
      styles.push(await appearance(field));
      assert.equal(await qty.inputValue(), '3');
      await field.click();
      await pick('잘 모르겠어요');
      await sheet.waitFor({ state: 'hidden' });
      assert.match(await field.innerText(), /10kg/);
      const lines = await field.locator('.value').evaluate(label => {
        const range = document.createRange();
        range.selectNodeContents(label);
        return range.getClientRects().length;
      });
      assert.equal(lines, 1, '10kg and pending kind must fit alongside the quantity');
      assert.equal(await qty.inputValue(), '3');
      await field.click();
      await pick('규격 변경');
      assert.equal(await count.inputValue(), '3');
      assert.equal(
        await sheet.getByRole('button', { name: '10kg', exact: true }).getAttribute('aria-current'),
        'true',
      );
      await count.fill('4');
      await pick('적용');
      await sheet.waitFor({ state: 'hidden' });
      assert.equal(await qty.inputValue(), '4');
      await field.click();
      await pick('규격 변경');
      await count.fill('8');
      await sheet.getByRole('button', { name: '닫기' }).click();
      await sheet.waitFor({ state: 'hidden' });
      assert.equal(await qty.inputValue(), '4');
      await panel.locator('[data-item-icon="세탁기"]').click();
      await pick('워시타워');
      await pick('담기');
      await sheet.waitFor({ state: 'hidden' });
      const workSummary = panel.locator('summary').filter({ hasText: '분해' });
      await workSummary.click();
      const origin = panel.getByRole('group', { name: '워시타워 출발지 분해', exact: true });
      const destination = panel.getByRole('group', { name: '워시타워 도착지 설치', exact: true });
      await destination.waitFor();
      const work = await panel.locator('[data-inventory-work]').boundingBox();
      const dimensions = [work.width, work.height, (await field.boundingBox()).height];
      console.log(host, 'work width, work height, item height', dimensions);
      styles.push(dimensions);
      assert.equal(
        await panel.locator('[data-inventory-work] [role=group]').count(),
        2,
        '종류 미정 세탁기에는 작업을 묻지 않음',
      );
      const disassemble = origin.getByRole('radio', { name: '분해 요청', exact: true });
      const direct = origin.getByRole('radio', { name: '직접 분해', exact: true });
      const install = destination.getByRole('radio', { name: '설치 요청', exact: true });
      for (const work of [disassemble, install]) {
        styles.push(await appearance(work.locator('..')));
        await work.check();
      }
      if (SHOTS) {
        await install.scrollIntoViewIfNeeded();
        await panel.screenshot({ path: path.join(SHOTS, host + '-inventory.png') });
      }
      await direct.check();
      assert.equal(await disassemble.isChecked(), false);
      assert(await install.isChecked());
      await origin.getByRole('radio', { name: '미정' }).check();
      assert.equal(await direct.isChecked(), false);
      assert.equal(await disassemble.isChecked(), false);
      await direct.check();
      await disassemble.check();
      assert.equal(await direct.isChecked(), false);
      assert(await install.isChecked());
      if (SHOTS) {
        await panel.locator('[data-inventory-work]').screenshot({ path: path.join(SHOTS, host + '-work.png') });
        await panel.screenshot({ path: path.join(SHOTS, host + '-inventory.png') });
      }
      if (host === 'customer') baseline = styles;
      else {
        assert.deepEqual(styles, baseline, '같은 규격 버튼, 수량, 품목 선택, 작업 요청의 스타일');
        await panel.getByRole('button', { name: '짐 목록 저장' }).click();
        await panel.waitFor({ state: 'hidden' });
        const stored = await post('staff', { id, key });
        assert.deepEqual(stored.inventory, []);
        const [washer, tower] = stored.consultation.changes.inventory;
        assert.equal(washer.sizeOnly, '10kg');
        assert.equal(washer.count, 4);
        assert(tower.disassemble && tower.install);
        assert(!tower.selfDisassembly);
        await page.reload();
        await page.getByRole('button', { name: '짐 목록 수정' }).click();
        assert.equal(await panel.getByLabel('세탁기 수량', { exact: true }).first().inputValue(), '4');
        await workSummary.click();
        assert(await disassemble.isChecked());
        assert(await install.isChecked());
        // Canceling the entire list also restores already saved quantities and work requests.
        await panel.getByLabel('세탁기 수량', { exact: true }).first().fill('7');
        await destination.getByRole('radio', { name: '필요 없음' }).check();
        assert(await disassemble.isChecked());
        await panel.getByRole('button', { name: '닫기', exact: true }).click();
        await panel.waitFor({ state: 'hidden' });
        await page.getByRole('button', { name: '짐 목록 수정' }).click();
        assert.equal(await panel.getByLabel('세탁기 수량', { exact: true }).first().inputValue(), '4');
        await workSummary.click();
        assert(await install.isChecked());
        await direct.check();
        await panel.getByRole('button', { name: '짐 목록 저장' }).click();
        await panel.waitFor({ state: 'hidden' });
        await page.getByRole('button', { name: '짐 목록 수정' }).click();
        await workSummary.click();
        assert(await direct.isChecked());
        assert.equal(await disassemble.isChecked(), false);
        assert(await install.isChecked());
        const updated = await post('staff', { id, key });
        assert.deepEqual(updated.inventory, []);
        const saved = updated.consultation.changes.inventory[1];
        assert(saved.selfDisassembly && saved.install && !saved.disassemble);
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS customer/staff washer type, size, quantity, cancel, work options, parity and persisted staff revision',
    );
  } catch (error) {
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'failed.png') });
    throw error;
  } finally {
    try {
      if (!STAFF_FIXTURE_ID) await post('remove', { id, key });
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
