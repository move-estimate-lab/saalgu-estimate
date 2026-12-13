// Exercise both entry points against the same local server. The server owns the resulting quotes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const { chooseDate } = require('./calendar-field.cjs');
const { openManualFloor } = require('./manual-floor.cjs');
const { continueCarryDetails } = require('./carry-steps.cjs');

const { ORIGIN, STAFF_KEY, CHROME, WK, PW } = process.env;
assert(STAFF_KEY && ['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
const stops = [
  { address: '서울 마포구 월드컵로 120', unit: '101동 201호', floor: '3', method: '계단' },
  { address: '서울 서대문구 연희로 48', unit: '503호', floor: '5', method: '엘리베이터' },
];
const move = {
  size: '11~20평',
  type: '포장이사',
  date: '2030-02-03',
  pickupDate: '2030-02-09',
  requestNote: '장롱은 안방에 놓아 주세요.',
};

const scenarios = [
  { ...move, storage: true, serviceChoice: move.type },
  {
    ...move,
    storage: false,
    size: '용달(작은 짐)',
    type: '일반이사',
    serviceChoice: '기사님과 함께 들어요',
  },
];

async function customerQuote(page, trip) {
  const act = (action) =>
    page
      .locator('[data-act="' + action + '"]:visible')
      .first()
      .click();
  async function enterAddress(stop) {
    await act('manualAddress');
    await page.locator('#manual').fill(stop.address);
    await act('useManual');
    await page.locator('[data-unit-address]').fill(stop.unit);
  }
  await page.goto(ORIGIN);
  if (trip.storage) {
    await page.locator('[data-value="' + trip.size + '"]').click();
    await page.locator('[data-key=type][data-value="' + trip.type + '"]').click();
    await act('addStorage');
    await act('storeToday');
    await chooseDate(page, page.locator('[data-field=pickupDate]'), trip.pickupDate);
    await act('next');
  } else {
    await page.locator('.truck').click();
    for (const stop of stops) {
      await enterAddress(stop);
      await act('continueVanAddress');
    }
    await page.locator('[data-act=vanOption][data-value=together]').click();
  }
  for (const stop of stops) {
    if (trip.storage) await enterAddress(stop);
    await openManualFloor(page);
    await page.locator('#floorValue').fill(stop.floor);
    await act('showCarry');
    await act(stop.method === '계단' ? 'stairsOnly' : 'liftRide');
    await continueCarryDetails(page);
  }
  if (!trip.storage) {
    await act('cargoDone');
    await chooseDate(page, page.locator('#dateValue'), trip.date);
  }
  if (trip.storage) {
    await act('finishPackingInventory');
    await page.locator('.review-answers [data-tool=inventory]').click();
    const inventoryPanel = page.locator('#quoteTools[open]');
    const packing = inventoryPanel.locator('[data-panel-packing] details');
    await packing.locator('summary').click();
    await packing.getByRole('radio', {name:'큰 짐은 없어요'}).check();
    await packing.getByRole('radio', {name:'있어요',exact:true}).check();
    await packing.locator('summary').click();
    assert.match(await packing.locator('summary').innerText(), /큰 짐 · 없어요[\s\S]*잔짐 · 있어요/);
    await inventoryPanel.locator('[data-inventory-action] button').click();
    await inventoryPanel.waitFor({state:'hidden'});
  }
  await act('contactSection');
  await page.locator('[data-person=name]').fill('검증 고객');
  await page.locator('[data-person=phone]').fill('01000000000');
  await page.locator('.contact-sheet .requests > summary').click();
  await page.getByRole('button', { name: '시간 제약', exact: true }).click();
  await page.locator('[data-field=requestNote]').fill(move.requestNote);
  await page.locator('[data-required]').check();
  const reply = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/submit');
  await act('next');
  const response = await reply;
  assert(response.ok());
  await page.locator('.receipt-id').waitFor();
  return response.request().postDataJSON().id;
}

async function staffQuote(page, id, trip) {
  await page.goto(ORIGIN + '/?staff#' + key);
  await page.locator('#staffFilter').fill(id.slice(0, 10));
  await page.locator('.staff-row:visible').click();
  const panel = page.locator('.case-edit-panel[open]');
  const edit = (label) => page.getByRole('button', { name: label + ' 수정', exact: true }).click();
  async function save(label) {
    await panel.getByRole('button', { name: label + ' 저장', exact: true }).click();
    await panel.waitFor({ state: 'hidden' });
  }
  async function select(label, value) {
    const group = panel.locator('details').filter({has: page.locator('summary[aria-label="'+label+'"]')}).first();
    await group.locator('summary').first().click();
    const card = group.locator('button').filter({hasText:value});
    const exactValue = group.locator('button[data-value="'+value+'"]');
    await (await exactValue.count() ? exactValue : card.first()).click();
  }

  await edit('이사 방식');
  await select('집 크기', trip.size);
  await select('이사 방식', trip.serviceChoice);
  await save('이사 방식');
  await edit('이사 일정·보관');
  if (trip.storage) await panel.getByRole('button', { name: '보관 후에 받아요' }).click();
  await chooseDate(
    page,
    panel.getByRole('button', { name: trip.storage ? '짐 맡기는 날' : '이사 날짜' }),
    trip.date,
  );
  if (trip.storage)
    await chooseDate(page, panel.getByRole('button', { name: '짐 받는 날' }), trip.pickupDate);
  await save('일정');

  for (const [index, stop] of stops.entries()) {
    const label = index === 0 ? '출발지' : '도착지';
    await edit(label);
    await panel.getByRole('button',{name:'직접 입력'}).click();
    await panel.getByLabel('도로명주소 또는 동네', { exact: true }).fill(stop.address);
    const unit = panel.getByLabel('상세주소', { exact: true });
    await unit.fill(stop.unit);
    await unit.blur();
    await save(label);
    await edit(label + ' 층수');
    await panel.getByLabel('층수', { exact: true }).fill(stop.floor);
    await save('층수');
    await edit(label + ' 운반');
    await panel.getByRole('button', { name: new RegExp('^' + stop.method + '(?:$|\\s)') }).click();
    await save('운반 조건');
  }
  await edit('짐 목록');
  const packing = panel.locator('details').filter({ has: page.getByRole('radio', { name: '큰 짐은 이게 전부예요', includeHidden: true }) });
  if (trip.storage) {
    await packing.locator('summary').click();
    const large = packing.getByRole('radio', { name: '큰 짐은 이게 전부예요' });
    const loose = packing.getByRole('radio', { name: '있어요', exact: true });
    assert.equal(await large.isChecked(), false);
    assert.equal(await loose.isChecked(), false);
    await large.check();
    await loose.check();
    await panel.getByRole('button', { name: '닫기' }).click();
    await panel.waitFor({ state: 'hidden' });
    await edit('짐 목록');
    await packing.locator('summary').click();
    assert.equal(await large.isChecked(), false);
    assert.equal(await loose.isChecked(), false);
    await large.check();
    await loose.check();
    await save('짐 목록');
    await page.reload();
    await edit('짐 목록');
    await packing.locator('summary').click();
    assert(await large.isChecked());
    assert(await loose.isChecked());
    assert.equal(await packing.getByRole('button', { name: '짐 목록에 추가' }).count(), 0);
  } else assert.equal(await packing.count(), 0);
  await panel.getByRole('button', { name: '닫기' }).click();
  await panel.waitFor({ state: 'hidden' });
  await edit('요청·통화 메모');
  await panel.getByRole('button', { name: '시간 제약', exact: true }).click();
  await panel.getByLabel('요청 메모', { exact: true }).fill(move.requestNote);
  await save('메모');

  await edit('출발지 층수');
  await panel.getByLabel('층수', { exact: true }).fill('8');
  await panel.getByRole('button', { name: '닫기' }).click();
  await panel.waitFor({ state: 'hidden' });
  await page.reload();
  await edit('출발지 층수');
  assert.equal(await panel.getByLabel('층수', { exact: true }).inputValue(), stops[0].floor);
  await panel.getByRole('button', { name: '닫기' }).click();
  await panel.waitFor({ state: 'hidden' });
}

(async () => {
  const pw = require(PW || 'playwright');
  const browser = await pw[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  async function verify(trip) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      hasTouch: true,
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date(move.date + 'T12:00:00+09:00'));
    const ids = [];
    async function post(action, data) {
      const res = await page.request.post(ORIGIN + '/api/' + action, {
        headers: { Origin: ORIGIN },
        data,
      });
      assert(res.ok(), action + ' ' + res.status());
      return res.json();
    }
    const record = (id) => post('staff', { id, key });
    try {
      const customerId = await customerQuote(page, trip);
      ids.push(customerId);
      const customer = await record(customerId);
      const staffId = randomUUID();
      await post('submit', {
        id: staffId,
        record: {
          name: '검증 고객',
          phone: '01000000000',
          size: '10평 이하',
          type: '일반이사',
          consents: { contact: true, partner: true },
        },
      });
      ids.push(staffId);
      const before = await record(staffId);
      await staffQuote(page, staffId, trip);
      const stored = await record(staffId);
      const draft = { ...stored, ...stored.consultation.changes };
      for (const removed of stored.consultation.removed || []) delete draft[removed];

      const expected = {
        type: trip.storage ? '보관이사' : trip.type,
        ...(trip.storage ? { storagePacking: trip.type, pickupDate: trip.pickupDate, largeItemStatus: '목록이 전부예요', looseItemStatus: '있어요' } : {}),
        size: trip.size,
        date: trip.date,
        requestNote: move.requestNote,
        a0: stops[0].address,
        a1: stops[1].address,
        detail0: '201호',
        block0: '101동',
        detail1: '503호',
        f0: stops[0].floor,
        f1: stops[1].floor,
        way0: stops[0].method,
        way1: stops[1].method,
      };
      for (const [field, value] of Object.entries(expected)) {
        assert.equal(customer[field], value, '고객 ' + field);
        assert.equal(draft[field], value, '상담 후 ' + field);
        assert.equal(stored[field], before[field], '상담 전 ' + field);
      }
      assert.deepEqual(customer.requests, ['시간 제약']);
      assert.deepEqual(draft.requests, customer.requests);
      const { quoteConditions } = await import('@move-estimate-lab/quote-domain');
      assert.deepEqual(
        quoteConditions(draft),
        quoteConditions(customer),
        '운임 계산에 전달되는 전체 조건',
      );
      assert.deepEqual(stored.quote, before.quote, '원본 견적');
      assert.deepEqual(
        stored.consultation.quote,
        customer.quote,
        '독립적으로 생성한 상담 후·고객 견적',
      );
      assert.deepEqual(
        stored.consultation.quote,
        (await post('preview', { conditions: draft })).quote,
        '재계산 금액과 세부 항목',
      );
      assert.deepEqual(errors, []);
      console.log(
        'PASS',
        trip.serviceChoice,
        customer.quote.low,
        customer.quote.high,
        '— identical stored conditions, pricing input and quotes; original and cancellation preserved',
      );
    } finally {
      try {
        for (const id of ids) await post('remove', { id, key });
      } finally {
        await page.context().close();
      }
    }
  }
  try {
    for (const trip of scenarios) await verify(trip);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
