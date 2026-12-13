// Run against an isolated server. Verify the persisted consultation version and the untouched intake.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { ORIGIN, STAFF_KEY, PW, WK, CHROME, SHOTS } = process.env;
assert(ORIGIN && STAFF_KEY);

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
  const id = randomUUID();
  const vehicleId = randomUUID();
  page.setDefaultTimeout(5000);
  const post = async (action, data) => {
    const response = await page.request.post(ORIGIN + '/api/' + action, {
      headers: { Origin: ORIGIN },
      data,
    });
    assert(response.ok(), action + ' ' + response.status());
    return response.json();
  };
  const latest = async () => {
    const record = await post('staff', { id, key });
    const estimate = { ...record, ...record.consultation.changes };
    for (const field of record.consultation.removed) delete estimate[field];
    return estimate;
  };
  const panel = page.locator('.case-edit-panel[open]');
  const input = panel.getByRole('textbox', { name: '층수', exact: true });
  const action = (label) => panel.getByRole('button', { name: label, exact: true });
  const open = async (label) => {
    await page.getByRole('button', { name: label + ' 수정', exact: true }).click();
    await panel.waitFor();
  };
  const close = () => panel.waitFor({ state: 'hidden' });
  const save = async (label) => {
    await action(label).click();
    await close();
  };
  async function openRecord(recordId) {
    await page.goto(ORIGIN + '/?staff#' + key);
    await page.locator('#staffFilter').fill(recordId.slice(0, 10));
    await page.locator('.staff-row:visible').click();
  }
  async function cancel() {
    await action('닫기').click();
    await close();
  }
  async function chooseHelp(value) {
    await panel.getByRole('button', { name: /함께 짐을 들 분,/ }).click();
    const options = page.locator('dialog[open] .choice-options');
    await options.getByRole('button', { name: value, exact: true }).click();
    await options.waitFor({ state: 'hidden' });
  }
  async function checkStop(index) {
    const stop = index ? '도착지' : '출발지';
    const street = panel.getByLabel('도로명주소 또는 동네', {exact:true});
    const unit = panel.getByLabel('상세주소', {exact:true});
    const memo = panel.getByLabel('운반 메모', {exact:true});
    const snapshot = await latest();
    const oldStreet = snapshot['a' + index];
    // Address lookup is a nested sheet. Browser Back returns to the still-edited stop.
    await open(stop);
    await unit.fill('105동 201호');
    await panel.getByRole('button', {name:stop + ' 주소 검색'}).click();
    await panel.locator('.case-postal-dialog[open]').waitFor();
    await page.goBack();
    await panel.locator('.case-postal-dialog').waitFor({state:'hidden'});
    assert.equal(await unit.inputValue(), '105동 201호');
    await page.goForward();
    await panel.locator('.case-postal-dialog[open]').waitFor();
    await panel.getByRole('button', { name: '주소 검색 닫기' }).click();
    await panel.locator('.case-postal-dialog').waitFor({state: 'hidden'});
    await action('나중에 입력').click();
    assert.equal(await unit.count(), 0);
    if (index) {
      const area = panel.getByLabel('예상 지역 (선택)');
      await area.fill('서울 마포구');
      await area.blur();
    }
    await action('기존 주소 사용').click();
    assert.equal(await unit.inputValue(), '105동 201호');
    await action('직접 입력').click();
    assert.equal(await street.inputValue(), oldStreet);
    await street.fill('서울 용산구 취소길 1');
    await cancel();
    await open(stop);
    await action('직접 입력').click();
    assert.equal(await street.inputValue(), oldStreet);
    const nextUnit = index ? '103동 603호' : '101동 401호';
    await unit.fill(nextUnit);
    await save(stop + ' 저장');
    await open(stop);
    assert.equal(await unit.inputValue(), nextUnit);
    await action('직접 입력').click();
    assert.equal(await street.inputValue(), oldStreet);
    await cancel();
    // Numeric and deferred floors round-trip independently of the transport answer.
    await open(stop + ' 층수');
    const firstFloor = await input.inputValue();
    await action('층수는 아직 미정이에요').click();
    await cancel();
    await open(stop + ' 층수');
    assert.equal(await input.inputValue(), firstFloor);
    await input.fill('7');
    await save('층수 저장');
    await open(stop + ' 층수');
    assert.equal(await input.inputValue(), '7');
    await cancel();
    // Additional methods, people and memos use one draft and preserve cancellation.
    await open(stop + ' 운반');
    const beforeMemo = await memo.inputValue();
    await panel.getByRole('button', {name:/스카이차.*작업대로/}).click();
    await memo.fill('취소한 운반 메모');
    await cancel();
    await open(stop + ' 운반');
    assert.equal(await memo.inputValue(), beforeMemo);
    assert.equal((await latest())['way' + index], snapshot['way' + index]);
    await panel.locator('.carry').filter({hasText:'엘리베이터'}).click();
    await chooseHelp('2명 이상');
    const nextMemo = stop + ' 현관 앞에서 연락';
    await memo.fill(nextMemo);
    await save('운반 조건 저장');
    await open(stop + ' 운반');
    assert.equal(await panel.locator('.carry[aria-pressed="true"]').innerText().then(t=>t.includes('엘리베이터')), true);
    assert.equal(await memo.inputValue(), nextMemo);
    assert.equal(await panel.locator('select').inputValue(),'2명 이상');
    await cancel();
  }
  try {
    await post('submit', {
      id,
      record: {
        name: '테스트 고객',
        phone: '01000000000',
        consents: { contact: true, partner: true },
        size: '11~20평',
        type: '일반이사',
        a0: '테스트 출발 주소',
        f0: '2',
        way0: '계단',
        check0: '층수 변경',
        helpers0: '1명',
        a1: '테스트 도착 주소',
        detail1: '101호',
        f1: '1',
        floorSource1: 'unit',
        way1: '계단 없이 운반',
        n1: '예약된 시간에 도착',
      },
    });
    await openRecord(id);
    // The consultant can amend a memo without confirming an unrelated, pending transport check.
    await open('출발지 운반');
    await panel.getByLabel('운반 메모', {exact:true}).fill(' 오전 도착 ');
    await save('운반 조건 저장');
    assert.equal((await latest()).check0, '층수 변경');
    assert.equal((await latest()).n0, '오전 도착');
    await open('출발지 운반');
    await panel.locator('.carry').filter({hasText:'층수에 따라 계산'}).click();
    await save('운반 조건 저장');
    assert.equal((await latest()).check0, undefined);
    assert.equal((await latest()).helpers0, '1명');
    // The full information row is the edit target, including its label and its trailing arrow.
    const floorRow = page.getByRole('button', { name: '출발지 층수 수정' });
    const carryRow = page.getByRole('button', { name: '출발지 운반 수정' });
    for (const row of [floorRow, carryRow]) {
      const aligned = await row.evaluate((el) => {
        const label = el.querySelector(':scope > b')?.getBoundingClientRect();
        const value = el.querySelector(':scope > span')?.getBoundingClientRect();
        const arrow = el.querySelector(':scope > i')?.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return label && value && arrow && box.height >= 44 &&
          Math.abs(label.top - value.top) <= 1 && Math.abs(box.right - arrow.right) < 8;
      });
      assert(aligned, '편집 행 라벨·값의 첫 줄과 오른쪽 화살표 위치');
    }
    await floorRow.click({position: {x: 2, y: 21}});
    await panel.waitFor();
    await input.fill('1000');
    await input.press('Enter');
    assert(await panel.isVisible());
    assert(await input.evaluate((el) => !el.validity.valid));
    await input.fill('3');
    await input.press('Enter');
    await close();
    assert.equal((await latest()).f0, '3');
    assert.equal((await latest()).way0, '계단');
    await open('도착지');
    const detail = panel.getByLabel('상세주소', { exact: true });
    await detail.fill('502호');
    await detail.blur();
    await detail.fill('101호');
    await save('도착지 저장');
    assert.equal((await latest()).way1, '계단 없이 운반');
    await open('도착지 층수');
    if (SHOTS) {
      await panel.getByRole('button', { name: '지하', exact: true }).waitFor();
      await panel.screenshot({
        path: require('node:path').join(SHOTS, 'staff-destination-floor.png'),
        animations: 'disabled',
      });
    }
    await action('반지하').click();
    assert(await input.isDisabled());
    await save('층수 저장');
    let data = await latest();
    assert.equal(data.f1, '반지하');
    assert(!data.way1);
    assert.equal(data.n1, '예약된 시간에 도착');
    await open('도착지 층수');
    assert.equal(await input.inputValue(), '반지하');
    await action('지하').click();
    assert(await input.isEnabled());
    await input.fill('2');
    await input.press('Enter');
    await close();
    assert.equal((await latest()).f1, '지하 2');
    await open('도착지 층수');
    await action('층수는 아직 미정이에요').click();
    assert(await input.isDisabled());
    await save('층수 저장');
    await open('도착지 층수');
    assert.equal(await input.inputValue(), '미정');
    await action('지상').click();
    await input.fill('4');
    await action('닫기').click();
    await close();
    assert((await latest()).skip1);
    await open('도착지');
    await panel.getByRole('button',{name:'직접 입력'}).click();
    await panel.getByLabel('도로명주소 또는 동네', { exact: true }).fill('서울 역삼동');
    await save('도착지 저장');
    data = await latest();
    assert.equal(data.a1, '서울 역삼동');
    assert.equal(data.region1, true);
    assert(!data.skip1 && !data.f1 && !data.way1 && !data.n1);
    await open('도착지');
    await panel.getByRole('button',{name:'직접 입력'}).click();
    await panel.getByLabel('도로명주소 또는 동네', { exact: true }).fill('');
    await action('도착지 저장').click();
    assert(await panel.isVisible());
    assert(await panel.getByLabel('도로명주소 또는 동네', { exact: true }).evaluate((el) => !el.validity.valid));
    await action('나중에 입력').click();
    await save('도착지 저장');
    assert((await latest()).pending);
    await open('도착지');
    await panel.getByRole('button',{name:'직접 입력'}).click();
    await panel.getByLabel('도로명주소 또는 동네', { exact: true }).fill('테스트길 10');
    await save('도착지 저장');
    data = await latest();
    assert.equal(data.a1, '테스트길 10');
    assert(!data.pending && !data.region1);
    await open('도착지 운반');
    assert.equal(await panel.getByRole('button', { name: /계단 없이 운반/ }).count(), 0);
    await panel.locator('.carry').filter({ hasText: '층수에 따라 계산' }).click();
    await panel.getByLabel('운반 메모', { exact: true }).fill('도착 전 연락');
    await save('운반 조건 저장');
    data = await latest();
    assert.equal(data.way1, '계단');
    assert.equal(data.n1, '도착 전 연락');
    await open('도착지 운반');
    await panel.getByRole('button', { name: '미정', exact:true }).click();
    await save('운반 조건 저장');
    data = await latest();
    assert.equal(data.way1, '상담 후 결정');
    assert.equal(data.n1, '도착 전 연락');
    for (const stop of [0, 1]) await checkStop(stop);
    await open('도착지');
    await action('나중에 입력').click();
    await panel.getByLabel('예상 지역 (선택)').fill('서울 마포구');
    await save('도착지 저장');
    assert.equal((await latest()).pending, true);
    await open('도착지');
    assert.equal(await panel.getByLabel('예상 지역 (선택)').inputValue(), '서울 마포구');
    await cancel();
    // Vehicle-only moves collect the meeting place on both stops, without floor or carry panels.
    await post('submit', {id:vehicleId,record:{
      name:'용달 주소 확인', phone:'01000000000', consents:{contact:true,partner:true},
      size:'용달(작은 짐)', type:'단순 운송', a0:'서울 마포구 월드컵로 120', a1:'서울 서대문구 연희로 48',
    }});
    await openRecord(vehicleId);
    for (const stop of ['출발지','도착지']) {
      assert.equal(await page.getByRole('button', {name:stop + ' 층수 수정',exact:true}).count(),0);
      assert.equal(await page.getByRole('button', {name:stop + ' 운반 수정',exact:true}).count(),0);
      await open(stop);
      const handoff = panel.getByLabel('차량을 만날 곳');
      await handoff.fill('취소할 장소');
      await cancel();
      await open(stop);
      assert.equal(await handoff.inputValue(),'');
      await handoff.fill(stop + ' 주차장');
      await save(stop + ' 저장');
      await open(stop);
      assert.equal(await handoff.inputValue(),stop + ' 주차장');
      await cancel();
    }
    const intake = await post('staff', { id, key });
    assert.equal(intake.f0, '2');
    assert.equal(intake.f1, '1');
    assert.equal(intake.way1, '계단 없이 운반');
    console.log(
      'PASS six staff stop panels: cancel, save, reopen, nested address navigation, helper count, transport memo, pending region and vehicle-only meeting places',
    );
  } finally {
    try {
      for (const recordId of [id, vehicleId]) {
        const removed = await page.request.post(ORIGIN + '/api/remove', {
          headers: { Origin: ORIGIN }, data: { id: recordId, key },
        });
        assert(removed.ok() || removed.status() === 404);
      }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
