const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  { randomUUID } = require('node:crypto'),
  path = require('node:path');
const { PW, CHROME, WK, ORIGIN, STAFF_KEY, WIDTH, SHOTS } = process.env;
(async () => {
  const b = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  const p = await b.newPage({
    viewport: { width: Number(WIDTH) || 947, height: 793 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(4000);
  assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim(),
    id = randomUUID();
  const api = async (a, data) => {
    const r = await p.request.post(ORIGIN + '/api/' + a, { headers: { Origin: ORIGIN }, data });
    assert(r.ok(), a + ' ' + r.status());
    return r.json();
  };
  try {
    await api('submit', {
      id,
      record: {
        name: '가상 고객',
        phone: '01000000000',
        consents: { contact: true, partner: true },
        size: '11~20평',
        type: '포장이사',
        a0: '마포구',
        a1: '중구',
        requests: ['분해·조립'],
        requestNote: '책상은 분해한 뒤 운반해 주세요.',
        inventory: [],
      },
    });
    await p.goto(ORIGIN);
    await p.locator('[data-act=unknown]').first().click();
    await p.locator('header [data-act=call]').first().click();
    const customer = p.locator('dialog.callback[open]');
    await customer.locator('.requests>summary').click();
    const ct = customer.getByRole('button', { name: '분해·조립', exact: true }),
      cm = customer.getByLabel('요청 메모', { exact: true });
    await ct.click();
    await cm.fill('책상은 분해한 뒤 운반해 주세요.');
    const shape = (el) =>
      el.evaluate((e) => {
        const s = getComputedStyle(e);
        return [
          s.borderRadius,
          s.borderWidth,
          s.borderColor,
          s.backgroundColor,
          s.color,
          s.fontWeight,
          s.fontSize,
          s.padding,
          s.lineHeight,
        ];
      });
    await cm.blur();
    const gapBetween = async (host, note) => {
      const tags = await host.getByRole('group', { name: '추가 요청', exact: true }).boundingBox();
      const label = await note.locator('..').boundingBox();
      return Math.round(label.y - tags.y - tags.height);
    };
    const cs = [await shape(ct), await shape(cm)];
    const customerGap = await gapBetween(customer, cm);
    if (SHOTS) await customer.screenshot({ path: path.join(SHOTS, 'customer-notes.png') });
    await p.goto(ORIGIN + '/?staff#' + key);
    await p.locator('#staffFilter').fill(id.slice(0, 10));
    await p.locator('.staff-row:visible').click();
    const open = () => p.getByRole('button', { name: '요청·통화 메모 수정' }).click();
    const modal = p.locator('.case-edit-panel[open]');
    const close = async () => {
      await modal.getByRole('button', { name: '닫기' }).click();
      await modal.waitFor({ state: 'hidden' });
    };
    await open();
    const tag = (n) => modal.getByRole('button', { name: n, exact: true });
    const memo = modal.getByLabel('요청 메모', { exact: true }),
      call = modal.getByLabel('통화 메모', { exact: true });
    assert.deepEqual([await shape(tag('분해·조립')), await shape(memo)], cs);
    assert.equal(await gapBetween(modal, memo), customerGap, '요청 태그와 메모 간격');
    await tag('시간 제약').click();
    await memo.fill('임시 요청');
    await call.fill('임시 통화');
    await close();
    await open();
    assert.equal(await tag('시간 제약').getAttribute('aria-pressed'), 'false');
    assert.equal(await memo.inputValue(), '책상은 분해한 뒤 운반해 주세요.');
    assert.equal(await call.inputValue(), '');
    await tag('시간 제약').click();
    await memo.fill('책상 분해 요청, 오전 운반을 원해요.');
    await call.fill('관리실에 사다리차 진입을 확인할 예정');
    await call.blur();
    if (SHOTS) await modal.screenshot({ path: path.join(SHOTS, 'notes.png') });
    await tag('메모 저장').click();
    await modal.waitFor({ state: 'hidden' });
    await p.reload();
    await open();
    assert.equal(await tag('시간 제약').getAttribute('aria-pressed'), 'true');
    assert.equal(await memo.inputValue(), '책상 분해 요청, 오전 운반을 원해요.');
    assert.equal(await call.inputValue(), '관리실에 사다리차 진입을 확인할 예정');
    await close();
    const stored = await api('staff', { id, key });
    assert.equal(stored.requestNote, '책상은 분해한 뒤 운반해 주세요.');
    assert.deepEqual(stored.requests, ['분해·조립']);
    assert.equal(
      stored.consultation.answers['통화 메모'].value,
      '관리실에 사다리차 진입을 확인할 예정',
    );
    await open();
    await tag('시간 제약').click();
    await call.fill('');
    await tag('메모 저장').click();
    await modal.waitFor({ state: 'hidden' });
    await open();
    assert.equal(await tag('시간 제약').getAttribute('aria-pressed'), 'false');
    assert.equal(await call.inputValue(), '');
    assert.equal(await memo.inputValue(), '책상 분해 요청, 오전 운반을 원해요.');
    console.log(
      'PASS customer/staff request presentation, cancel, original, revision, saved and cleared notes',
    );
  } finally {
    try {
      await api('remove', { id, key });
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
