const { withStaffCase } = require('./support/staff-case.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { SHOTS: DIR, HEIGHT = '800' } = process.env;
withStaffCase(async ({ p, read, shot }) => {
  const summaries = {};
  const panel = p.locator('.case-edit-panel[open]');
  const names = {
    origin: '출발지',
    originFloor: '출발지 층수',
    originCarry: '출발지 운반',
    destination: '도착지',
    destinationFloor: '도착지 층수',
    destinationCarry: '도착지 운반',
    schedule: '이사 일정·보관',
    plan: '이사 방식',
    inventory: '짐 목록',
    notes: '고객 요청·통화 메모',
  };
  const doc = p.locator('.case-paper');
  const baseline = await read();
  let revision = 0;
  const outcomes = {};
  const changes = {};
  const mutate = async (id, confirm) => {
    if (['origin', 'destination'].includes(id)) {
      const street = panel.locator('[name=street]'),
        unit = panel.locator('[name=unit]');
      if (!confirm) {
        await unit.fill('타이핑 중');
        await panel.locator('.address-search-trigger').tap();
        const sub = panel.locator('.case-postal-dialog[open]');
        await sub.waitFor();
        await sub.frameLocator('iframe').getByRole('searchbox').waitFor();
        await p.goBack();
        await sub.waitFor({ state: 'hidden' });
        assert.equal(await unit.inputValue(), '타이핑 중');
      }
      const value = (id === 'origin' ? '출발 예시로 11' : '도착 예시로 22') + (confirm ? '' : ' 취소');
      await street.fill(value);
      await unit.fill(id === 'origin' ? '301호' : '702호');
      changes[id === 'origin' ? 'a0' : 'a1'] = value;
      changes[id === 'origin' ? 'detail0' : 'detail1'] = id === 'origin' ? '301호' : '702호';
    } else if (id.endsWith('Floor')) {
      await panel.getByRole('button', { name: id === 'originFloor' ? '지상' : '지하', exact: true }).click();
      await panel.getByLabel('층수', { exact: true }).fill(confirm ? (id === 'originFloor' ? '7' : '3') : '9');
      if (id === 'originFloor') {
        const level = confirm ? '7.5' : '9.5';
        await panel.getByRole('button', { name: level + '층으로 변경', exact: true }).click();
        changes.f0 = level;
      }
    } else if (id.endsWith('Carry')) {
      const name = id === 'originCarry' ? '계단' : '엘리베이터';
      await panel.locator('.carry').filter({ hasText: name }).first().tap();
      await panel.getByLabel('운반 메모', { exact: true }).fill(confirm ? id + ' 확인' : '취소한 운반 메모');
      changes[id === 'originCarry' ? 'way0' : 'way1'] = name;
      changes[id === 'originCarry' ? 'n0' : 'n1'] = id + ' 확인';
    } else if (id === 'schedule') {
      const deferred = panel.getByRole('button', { name: '아직 미정이에요', exact: true });
      const canTap = await deferred.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 2));
      });
      assert(canTap);
      await deferred.tap();
    } else if (id === 'plan') {
      await panel.locator('summary[aria-label="집 크기"]').click();
      await panel.getByRole('button', { name: /21~45평/ }).tap();
      changes.size = '21~45평';
    } else if (id === 'inventory') {
      await panel.getByRole('button', { name: '세탁기 늘리기', exact: true }).tap();
    } else {
      await panel.getByRole('button', { name: '폐기', exact: true }).tap();
      const note = panel.getByLabel('통화 메모', { exact: true });
      assert(
        await note.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 2));
        }),
      );
      await panel.getByLabel('요청 메모', { exact: true }).fill(confirm ? '폐기할 짐 확인' : '취소한 입력');
      await note.fill(confirm ? '처리 비용 확인' : '취소한 통화');
      changes.requestNote = '폐기할 짐 확인';
    }
  };
  const save = [
    '출발지 저장',
    '층수 저장',
    '운반 조건 저장',
    '도착지 저장',
    '층수 저장',
    '운반 조건 저장',
    '일정 저장',
    '이사 방식 저장',
    '짐 목록 저장',
    '메모 저장',
  ];
  for (const [id, label] of Object.entries(names)) {
    const original = await doc.innerText();
    const beforeData = await read();
    const trigger = p.getByRole('button', { name: label + ' 수정', exact: true });
    await trigger.scrollIntoViewIfNeeded();
    // Keep mobile taps independent of the keyboard focus path.
    const openEditor = () => (+process.env.WIDTH < 800 ? trigger.tap() : trigger.click());
    await trigger.evaluate((el) => {
      el.addEventListener(
        'pointerdown',
        () => {
          const before = { top: el.getBoundingClientRect().top, scroll: scrollY, shift: 0 };
          window.controlPosition = before;
          const sample = () => {
            if (window.controlPosition !== before) return;
            before.shift = Math.max(before.shift, Math.abs(el.getBoundingClientRect().top - before.top));
            requestAnimationFrame(sample);
          };
          sample();
        },
        { once: true },
      );
    });
    await openEditor();
    await panel.waitFor();
    await shot(id);
    const snapshot = await panel.evaluate((el) => {
      const footer = el.querySelector('footer, .panel-footer');
      const rect = footer?.getBoundingClientRect();
      const body = el.querySelector('.panel-body');
      const shape = {
        over: el.scrollWidth - el.clientWidth,
        bodyOver: body ? body.scrollWidth - body.clientWidth : 0,
        focus: document.activeElement?.id === el.getAttribute('aria-labelledby'),
        footer: rect?.bottom,
        footerTop: rect?.top,
      };
      return { shape };
    });
    summaries[id] = { ...snapshot };
    fs.writeFileSync(DIR + '/audit.json', JSON.stringify(summaries, null, 1));
    await mutate(id, false);
    if (['origin', 'originFloor', 'destination', 'destinationFloor', 'inventory'].includes(id)) await p.goBack();
    else await panel.getByRole('button', { name: '닫기', exact: true }).click();
    await panel.waitFor({ state: 'hidden' });
    await p.waitForTimeout(220);
    const after = await trigger.evaluate((el) => ({
      top: el.getBoundingClientRect().top,
      scroll: scrollY,
      focus: document.activeElement === el,
    }));
    const before = await trigger.evaluate(() => {
      const pos = window.controlPosition;
      delete window.controlPosition;
      return pos;
    });
    Object.assign(summaries[id], { before, after });
    fs.writeFileSync(DIR + '/audit.json', JSON.stringify(summaries, null, 1));
    assert(before.shift < 2, 'background moved during ' + id + ' by ' + before.shift);
    console.log(
      id,
      'moved',
      Math.round(after.top - before.top),
      'focus',
      after.focus,
      'over',
      snapshot.shape.over,
      snapshot.shape.bodyOver,
      'footer',
      snapshot.shape.footer,
    );
    assert.equal(await doc.innerText(), original);
    assert.deepEqual(await read(), beforeData, 'cancel changed record ' + id);
    assert(after.focus, 'focus ' + id);
    assert(Math.abs(after.top - before.top) < 2, 'shift ' + id);
    assert(
      snapshot.shape.focus &&
        snapshot.shape.over <= 1 &&
        snapshot.shape.bodyOver <= 1 &&
        snapshot.shape.footer <= Number(HEIGHT) + 1,
      'clipping ' + id,
    );
    await openEditor();
    await panel.waitFor();
    await mutate(id, true);
    if (id === 'notes') await shot('entered-notes');
    const apply = panel.getByRole('button', { name: save[revision], exact: true });
    await apply.click();
    await panel.waitFor({ state: 'hidden' });
    await p.waitForTimeout(190);
    const current = await read();
    revision++;
    assert.equal(current.consultation.revision, revision);
    for (const [field, value] of Object.entries(baseline))
      if (!['reviewed', 'consultation', 'invalidLegacyChecks'].includes(field))
        assert.deepEqual(current[field], value, field + ' original changed');
    const effective = { ...current, ...current.consultation.changes };
    current.consultation.removed.forEach((k) => delete effective[k]);
    for (const [field, value] of Object.entries(changes))
      assert.deepEqual(effective[field], value, id + ' changed ' + field + ' ' + String(effective[field]));
    if (revision >= 2) assert(String(effective.f0).includes('7'));
    if (revision >= 5) assert.match(String(effective.f1), /지하\s*3|B3|-3/);
    if (revision >= 7) assert(!effective.date && effective.dateDeferred);
    if (revision >= 9) assert.equal(effective.inventory[0].count, 2);
    if (revision === 10) assert.equal(current.consultation.answers['통화 메모'].value, '처리 비용 확인');
    assert.equal(await trigger.evaluate((el) => document.activeElement === el), true, 'save focus ' + id);
    outcomes[id] = {
      revision,
      changes: Object.keys(current.consultation.changes),
      amount: [current.consultation.quote.low, current.consultation.quote.high],
    };
    fs.writeFileSync(DIR + '/saves.json', JSON.stringify(outcomes, null, 1));
    console.log('saved', id, revision);
  }
  fs.writeFileSync(DIR + '/audit.json', JSON.stringify(summaries, null, 1));
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
