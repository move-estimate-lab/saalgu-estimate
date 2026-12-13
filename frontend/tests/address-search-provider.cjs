// Exercise both provider contracts without a personal Kakao REST key.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PW, CHROME, WK, ORIGIN, STAFF_KEY, SHOTS, WIDTH, REVIEW_ONLY } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
const road = '서울 가상구 가상로 123',
  lot = '서울 가상구 가상동 1';
const result = {
  provider: 'local',
  more: false,
  places: [{ name: '가상 도서관', road, lot, id: 'fixture-library' }],
};
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  const p = await browser.newPage({
    viewport: { width: Number(WIDTH || 390), height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
  });
  const errors = [];
  const withStaff = !REVIEW_ONLY && Boolean(STAFF_KEY);
  const key = withStaff ? fs.readFileSync(STAFF_KEY, 'utf8').trim() : undefined;
  const id = withStaff ? randomUUID() : undefined;
  if (!withStaff)
    await p.route('**/*', (route) => {
      const request = new URL(route.request().url());
      if (request.origin !== new URL(ORIGIN).origin) return route.abort();
      if (request.pathname.startsWith('/api/') && request.pathname !== '/api/preview') {
        errors.push(request.pathname);
        return route.abort();
      }
      return route.continue();
    });
  const api = async (action, data) => {
    const response = await p.request.post(ORIGIN + '/api/' + action, {
      headers: { Origin: ORIGIN },
      data,
    });
    assert(response.ok());
    return response.json();
  };
  p.setDefaultTimeout(6500);
  p.on('pageerror', (e) => errors.push(e.message));
  const queries = [];
  await p.route('**/api/address-search', (r) => {
    const { query } = r.request().postDataJSON();
    if (query) queries.push(query);
    const response = query === '없는장소' || !query ? { provider: 'local', places: [], more: false } : result;
    return r.fulfill({ json: response });
  });
  const choose = async (frame) => {
    const q = frame.getByRole('searchbox');
    const beforeComposition = queries.length;
    await q.dispatchEvent('compositionstart');
    await q.fill('없');
    await p.waitForTimeout(450);
    assert.equal(queries.length, beforeComposition, '한글 조합 중에는 검색하지 않는다');
    await q.fill('없는장소');
    await q.dispatchEvent('compositionend');
    await frame.getByText(/검색 결과가 없어요/).waitFor();
    await q.fill('가상 도서관');
    await q.press('Enter');
    const row = frame.getByRole('button', { name: /가상 도서관.*도로명.*지번/ });
    assert((await row.innerText()).includes(road));
    assert((await row.innerText()).includes(lot));
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'places-fixture.png') });
    await row.click();
  };
  try {
    await p.goto(ORIGIN);
    await p.locator('.truck').click();
    const trigger = p.getByRole('button', { name: '주소 검색', exact: true });
    for (let i = 0; i < 2; i++) {
      await trigger.tap();
      await choose(p.frameLocator('#inlineSearch'));
      await p.locator('[data-unit-address]').waitFor();
      if (i === 0) await p.locator('[data-act=continueVanAddress]').tap();
    }
    if (!withStaff) {
      assert.deepEqual(errors, []);
      console.log('Guest entered both addresses through search, using a local provider fixture.');
      return;
    }
    await api('submit', {
      id,
      record: {
        size: '11~20평',
        type: '포장이사',
        name: '가상 고객',
        phone: '01000000000',
        consents: { contact: true, partner: true },
        inventory: [],
      },
    });
    await p.goto(ORIGIN + '/?staff#' + key);
    await p.locator('#staffFilter').fill(id.slice(0, 10));
    await p.locator('.staff-row:visible').click();
    for (const stop of ['출발지', '도착지']) {
      await p.getByRole('button', { name: stop + ' 수정', exact: true }).click();
      const panel = p.locator('.case-edit-panel[open]');
      await panel.getByRole('button', { name: stop + ' 주소 검색', exact: true }).click();
      await choose(panel.frameLocator('.case-postal-dialog iframe'));
      await panel.locator('.case-postal-dialog').waitFor({ state: 'hidden' });
      assert(await panel.getByText(road, { exact: true }).isVisible());
      await panel.getByRole('button', { name: stop + ' 저장', exact: true }).click();
      await panel.waitFor({ state: 'hidden' });
    }
    const record = await api('staff', { id, key });
    assert.equal(record.consultation.changes.a0, road);
    assert.equal(record.consultation.changes.a1, road);
    assert.deepEqual(errors, []);
    console.log(
      'PASS branded result selection with simulated Local provider, both stops, guest and saved staff revision',
    );
  } finally {
    try {
      if (withStaff) await api('remove', { id, key });
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
