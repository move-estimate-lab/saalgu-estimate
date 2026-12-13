const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const { PW, WK, CHROME, ORIGIN, STAFF_KEY, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));
const packed = '포장이사';
const van = '용달(작은 짐)';
const button = (scope, name) => scope.getByRole('button', { name, exact: true });

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1120, height: 860 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const key = fs.readFileSync(STAFF_KEY, 'utf8').trim();
  const id = randomUUID();
  const api = async (action, data) => {
    const response = await page.request.post(ORIGIN + '/api/' + action, { headers: { Origin: ORIGIN }, data });
    assert(response.ok(), action + ' ' + response.status());
    return response.json();
  };
  const panel = page.locator('.case-edit-panel[open]');
  const choices = panel.locator('details[name=case-plan-field][open]');
  const calendar = page.locator('#quoteTools[open]');
  const open = (name) => button(page, name + ' 수정').click();
  const finish = async (name) => {
    await button(panel, name).click();
    await panel.waitFor({ state: 'hidden' });
  };
  const field = (name) => panel.locator('summary[aria-label="'+name+'"]');
  const choose = async (name,value) => {
    if (!(await field(name).evaluate(el => el.parentElement.open))) await field(name).click();
    if (value === van) await choices.locator('.truck').click();
    else await choices.getByRole('button',{name:new RegExp(value)}).click();
  };
  const snapshot = async (name) => {
    if (!SHOTS) return;
    await panel.screenshot({ path: path.join(SHOTS, name + '.png') });
  };
  const dismissChild = async (child, how) => {
    if (how === 'escape') await page.keyboard.press('Escape');
    else await page.goBack();
    await child.waitFor({ state: 'hidden' });
    assert(await panel.isVisible());
  };
  const storage = button(panel,'보관 후 받기');
  const duration = panel.getByRole('textbox', { name: '예상 보관 기간' });
  try {
    await api('submit', { id, record: {
      size: '11~20평', type: packed, staff: '필요 없어요', date: '2099-02-05',
      a0: '출발 주소', a1: '도착 주소', name: '가상 패널 점검', phone: '01000000000',
      consents: { contact: true, partner: true },
    } });
    await page.goto(ORIGIN + '/?staff#' + key);
    await page.locator('#staffFilter').fill(id.slice(0, 8));
    await page.locator('.staff-row:visible').first().click();

    await open('이사 방식');
    await choose('주방 짐·옷 포장','함께 맡길게요');
    assert.equal(await choices.locator('button[aria-pressed=true] span').innerText(), '함께 맡길게요');
    await choose('집 크기', van);
    await field('이사 방식').click();
    for (const option of ['차량만 필요해요', '기사님과 함께 들어요', '집 안까지 맡길게요', '아직 모르겠어요']) {
      assert(await choices.getByRole('button',{name:new RegExp(option)}).isVisible());
    }
    assert((await choices.getByRole('button',{name:/기사님과 함께 들어요/}).innerText()).includes('집 안부터 함께 옮겨요'));
    await choose('이사 방식', '차량만 필요해요');
    await finish('닫기');
    await open('이사 방식');
    assert.equal(await field('집 크기').locator('span').nth(1).innerText(), '11~20평');
    assert.equal(await field('이사 방식').locator('span').nth(1).innerText(), packed);
    await choose('집 크기', van);
    await choose('이사 방식', '기사님과 함께 들어요');
    await panel.getByText('픽업 시간·동승 요청 (선택)',{exact:true}).click();
    await panel.getByLabel('희망 픽업 시간').fill('오전 11시');
    await panel.getByLabel('트럭 동승을 희망해요').check();
    await finish('이사 방식 저장');
    await open('이사 방식');
    assert.equal(await field('이사 방식').locator('span').nth(1).innerText(), '기사님과 함께 들어요');
    assert(await panel.getByLabel('트럭 동승을 희망해요').isChecked());
    assert.equal(await panel.getByLabel('희망 픽업 시간').inputValue(),'오전 11시');
    await field('이사 방식').click();
    if (SHOTS) await choices.screenshot({ path: path.join(SHOTS, 'van-options.png') });
    await field('이사 방식').click();
    await snapshot('plan');
    await finish('닫기');

    await open('이사 일정·보관');
    await storage.click();
    await duration.fill('2주');
    for (const how of ['escape', 'back']) {
      await button(panel, '짐 받는 날').click();
      await dismissChild(calendar, how);
      assert.equal(await duration.inputValue(), '2주');
    }
    await finish('닫기');
    await open('이사 일정·보관');
    assert(await storage.isVisible());
    await storage.click();
    assert.equal(await duration.inputValue(), '');
    await button(panel, '받는 날 미정').click();
    await duration.fill(' 2주 ');
    await finish('일정 저장');
    await page.reload();
    await open('이사 일정·보관');
    assert.equal(await duration.inputValue(), '2주');
    assert.equal(await button(panel, '받는 날 미정').getAttribute('aria-pressed'), 'true');
    assert.equal(await button(panel, '짐 받는 날').innerText(), '날짜 선택');
    await snapshot('schedule');

    await button(panel, '짐 받는 날').click();
    await calendar.locator('[data-tool=day][data-value="2099-02-05"]').click();
    await calendar.locator('[data-tool=applyDay]').click();
    await calendar.waitFor({ state: 'hidden' });
    assert.equal(await duration.isVisible(), false);
    await finish('일정 저장');
    await open('이사 일정·보관');
    assert.equal(await button(panel, '짐 맡기는 날').innerText(), await button(panel, '짐 받는 날').innerText());
    const record = await api('staff', { id, key });
    assert.equal(record.type, packed);
    assert.equal(record.consultation.changes.type, '보관이사');
    assert.equal(record.consultation.changes.pickupDate, record.date);
    console.log('PASS van choices, nested panel Escape/back, cancellation, save/reopen, storage period and same-day receipt');
  } finally {
    try { await api('remove', { id, key }); } finally { await page.close(); }
  }
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  try { await check(browser); } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
