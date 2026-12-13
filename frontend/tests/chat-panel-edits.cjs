const { tapCurrentQuestion } = require('./support/tap-current-question.cjs');
// Exercise edits from the transcript and from the resulting quote. No submission.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { PW, CHROME, WK, ORIGIN, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

async function verify(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 680,
    hasTouch: true,
    locale: 'ko-KR',
  });
  p.setDefaultTimeout(4900);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const url = new URL(r.request().url());
    if (url.origin !== ORIGIN) return r.abort();
    if (['/api/address-search', '/api/buildings'].includes(url.pathname)) return r.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return r.abort();
    }
    return r.continue();
  });
  const sheet = p.locator('dialog[data-estimate-sheet][open]');
  const nested = p.locator('#quoteTools[open]');
  const reply = (id) => p.locator('[data-chat-reply=' + id + ']');
  const tap = (selector) =>
    p
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  const street = p.locator('#chatStreet');
  const review = p.locator('.review-answers');
  const shot = async (label) => {
    if (SHOTS)
      await p.screenshot({ path: join(SHOTS, 'panel-' + width + '-' + label + '.png'), scale: 'css' });
  };
  const edit = async (trigger, title) => {
    const main = p.locator('#app main');
    const before = await main.innerText();
    await main.evaluate((el) => {
      window.originalQuestion = el.querySelector('[data-chat-question],[data-chat-review]');
    });
    await trigger.tap();
    await sheet.waitFor();
    assert.equal(await sheet.locator('#sheetTitle').innerText(), title);
    assert.equal(await main.innerText(), before, 'answer changed before commit');
    assert(
      await main.evaluate((el) => el.contains(window.originalQuestion)),
      'question remounted on opening',
    );
    assert.equal(await p.locator('header [data-act=cancelEdit]').count(), 0);
    await p.waitForTimeout(210);
    assert(
      await sheet.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.querySelector('.sheet-body').scrollWidth <= el.querySelector('.sheet-body').clientWidth + 1,
      ),
      'overflow ' + title,
    );
    const save = sheet.locator('button[type=submit][form]');
    if (await save.count())
      assert(
        await save.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.bottom <= innerHeight &&
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          );
        }),
        'footer obstructed ' + title,
      );
  };
  const previous = (id, title) => edit(reply(id).getByRole('button').first(), title);
  const row = (id, title) => edit(review.locator('[data-act=' + id + ']'), title);
  const close = async (action) => {
    if (action === 'save') await sheet.locator('button[type=submit][form]').tap();
    if (action === 'x') await sheet.locator('.sheet-close').tap();
    if (action === 'back') await p.goBack();
    if (action === 'escape') await p.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
  };
  const panelPosition = () =>
    sheet.evaluate((el) =>
      [el.querySelector('.panel-head'), el.querySelector('.panel-footer')].map((node) =>
        Math.round(node.getBoundingClientRect().top),
      ),
    );
  const unfinished = '도착지 작성 중';
  const resume = async () => {
    await p.waitForFunction(() => document.activeElement?.id === 'chatStreet' || document.activeElement?.hasAttribute('data-chat-edit'));
    if (await p.locator('[data-chat-edit]:focus').count()) {
      assert.equal(await street.inputValue(), unfinished);
      const rect = await street.boundingBox();
      if (rect.y + rect.height > height-74) await tapCurrentQuestion(p);
    }
    assert.equal(await street.inputValue(), unfinished);
    assert.equal(await p.locator('[data-chat-question=address1]').count(), 1);
    assert(
      await street.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.top >= 0 &&
          r.bottom <= innerHeight &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        );
      }),
      'input covered on return',
    );
  };
  const floor = sheet.getByRole('textbox', { name: '층수', exact: true });
  const price = sheet.locator('.panel-footer [aria-live]');
  try {
    await p.goto(ORIGIN + '/');
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await act('deferDate');
    await street.fill('서울 마포구 월드컵로 120');
    await act('sendChatStreet');
    await p.locator('[data-unit-address]').fill('201호');
    await p.getByRole('button', { name: '상세주소 보내기', exact: true }).tap();
    await act('showCarry');
    await act('stairsOnly');
    await act('skipStopNote');
    await street.fill(unfinished);
    await previous('scope', '이사 방식');
    await shot('scope');
    const scopePosition = await panelPosition();
    await sheet.locator('[data-value=반포장이사]').tap();
    assert.deepEqual(await panelPosition(), scopePosition, '방식 선택 시 제목이나 저장 버튼이 움직임');
    assert.match(await reply('scope').locator(':scope > div').innerText(), /^포장이사/);
    await sheet.locator('[data-tool=compare]').tap();
    await nested.locator('.compare-lead').waitFor();
    await p.goBack();
    await nested.waitFor({ state: 'hidden' });
    assert.equal(await sheet.locator('[data-value=반포장이사]').getAttribute('aria-pressed'), 'true');
    await close('x');
    await resume();
    assert.match(await reply('scope').locator(':scope > div').innerText(), /^포장이사/);
    await previous('scope', '이사 방식');
    await sheet.locator('[data-tool=findService]').tap();
    await nested.locator('.guide-answer').first().tap();
    await nested.locator('.guide-answer').last().tap();
    await nested.locator('[data-tool=applyService][data-value=반포장이사]').tap();
    await nested.waitFor({ state: 'hidden' });
    assert.equal(await sheet.locator('[data-value=반포장이사]').getAttribute('aria-pressed'), 'true');
    await close('save');
    await resume();
    assert.match(await reply('scope').locator(':scope > div').innerText(), /^반포장이사/);
    await previous('scope', '이사 방식');
    await sheet.locator('[data-value=포장이사]').tap();
    await close('save');
    await resume();
    await reply('scope').getByRole('button', { name: '주방 짐·옷 포장 수정' }).tap();
    await sheet.locator('[data-key=staff][data-value="필요 없어요"]').tap();
    await close();
    await resume();
    assert.match(await reply('scope').innerText(), /직접 포장/);
    await previous('schedule', '이사 일정');
    await shot('date');
    const datePosition = await panelPosition();
    await sheet.getByRole('button', { name: '보관 후 받기' }).tap();
    assert.deepEqual(await panelPosition(), datePosition, '보관 선택 시 제목이나 저장 버튼이 움직임');
    await sheet.getByRole('button', { name: '오늘', exact: true }).tap();
    await sheet.locator('[data-field=pickupDate]').tap();
    await nested.locator('[data-tool=day]:enabled').first().tap();
    await nested.locator('[data-tool=applyDay]').tap();
    await nested.waitFor({ state: 'hidden' });
    await shot('storage');
    await close('back');
    await resume();
    assert.equal(await reply('storeDate').count(), 0);
    await previous('schedule', '이사 일정');
    await sheet.locator('[data-value=moveDate]').tap();
    await nested.locator('[data-tool=jumpPeriod]').tap();
    await nested.locator('input[name=period]').fill('내년 봄');
    await nested.locator('button[form=periodForm]').tap();
    await nested.waitFor({ state: 'hidden' });
    await close('save');
    await resume();
    assert.match(await reply('schedule').innerText(), /내년 봄/);
    await previous('floor0', '출발지 층수');
    await shot('floor');
    const selectFloor = (name) => sheet.getByRole('button', { name, exact: true }).tap();
    await selectFloor('지하');
    assert.equal(await floor.inputValue(), '2');
    await floor.clear();
    await p.waitForTimeout(230);
    assert.match(await sheet.locator('output').innerText(), /[0-9]만 원/);
    await shot('floor-basement-empty');
    await floor.fill('9');
    await selectFloor('지상');
    assert.equal(await floor.inputValue(), '9');
    await close('escape');
    await resume();
    assert.match(await reply('floor0').innerText(), /2층/);
    await previous('floor0', '출발지 층수');
    await floor.fill('0');
    await floor.press('Enter');
    await sheet.locator('[role=alert]').filter({ hasText: /999층/ }).waitFor();
    await floor.fill('3');
    await floor.press('Enter');
    await close();
    await resume();
    assert.match(await reply('floor0').innerText(), /3층/);
    assert.match(await reply('carry0').innerText(), /계단/);
    await previous('carry0', '출발지 운반 방법');
    await shot('carry');
    assert(await sheet.getByRole('button', {name:/스카이차/}).isVisible());
    await close('back');
    await resume();
    assert.match(await reply('carry0').innerText(), /계단/);
    await previous('carry0', '출발지 운반 방법');
    await sheet.locator('.carry').filter({ hasText: '엘리베이터' }).tap();
    await close();
    await resume();
    assert.match(await reply('carry0').innerText(), /엘리베이터/);
    await previous('address0', '출발지 주소');
    await shot('address');
    const field = sheet.locator('[name=street]');
    const addressPosition = await panelPosition();
    await field.fill('');
    await sheet.locator('button[type=submit][form]').tap();
    await sheet.locator('[role=alert]:not(:empty)').waitFor();
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    assert.deepEqual(await panelPosition(), addressPosition, '주소 오류로 패널이 움직임');
    await shot('street-error');
    await field.fill('서울 종로구');
    assert.equal(await field.getAttribute('aria-invalid'), null);
    await sheet.locator('.address-search-trigger').tap();
    await sheet.locator('dialog[open]').waitFor();
    await p.goBack();
    await sheet.locator('dialog[open]').waitFor({ state: 'hidden' });
    assert.equal(await field.inputValue(), '서울 종로구');
    await close('x');
    await resume();
    await shot('return');
    assert.match(await reply('address0').innerText(), /월드컵로 120/);
    await street.fill('');
    await act('pending');
    await act('finishPackingInventory');
    await review.waitFor();
    for (const [action, title] of [
      ['editService', '이사 방식'],
      ['revisedate', '이사 일정'],
      ['edit2', '출발지 주소'],
      ['edit3', '도착지 주소'],
      ['editFloor0', '출발지 층수'],
      ['transport0', '출발지 운반 방법'],
    ]) {
      await row(action, title);
      if (action === 'editService')
        assert.equal(
          await sheet.locator('[data-key=staff][data-value="필요 없어요"]').getAttribute('aria-pressed'),
          'true',
        );
      if (action === 'edit2') assert.equal(await sheet.locator('[name=unit]').inputValue(), '201호');
      await close('x');
      await p.waitForFunction((cmd) => document.activeElement?.dataset?.act === cmd, action);
      assert.match(await review.innerText(), /월드컵로 120/);
    }
    await row('editFloor0', '출발지 층수');
    await floor.fill('5');
    await price.waitFor();
    await close('save');
    assert.match(await review.innerText(), /5층/);
    assert.match(await review.innerText(), /엘리베이터/);
    await p.reload();
    await review.waitFor();
    assert.match(await review.innerText(), /5층/);
    assert.match(await review.innerText(), /내년 봄/);
    await shot('review');
    // Moving the origin changes the building. Reconfirm just the invalidated facts.
    await row('edit2', '출발지 주소');
    await field.fill('서울 강남구 테헤란로 152');
    await close('save');
    assert.match(await review.innerText(), /테헤란로 152/);
    await act('next');
    await sheet.waitFor();
    assert.equal(await sheet.locator('#sheetTitle').innerText(), '출발지 층수');
    await floor.fill('4');
    await close('save');
    await act('next');
    await sheet.waitFor();
    assert.equal(await sheet.locator('#sheetTitle').innerText(), '출발지 운반 방법');
    await sheet.locator('.carry').filter({ hasText: '계단' }).first().tap();
    await close();
    assert.match(await review.innerText(), /4층/);
    assert.match(await review.innerText(), /계단/);
    assert.match(await review.innerText(), /내년 봄/);
    assert.deepEqual(errors, []);
    console.log('PASS', width, height, '채팅·견적, 다섯 항목, 비교·추천·달력·주소 검색, 저장/취소/뒤로/복원');
  } catch (error) {
    await shot('failure');
    console.error(width, errors, (await p.locator('body').innerText()).slice(-340));
    throw error;
  } finally {
    await p.close();
  }
}

(async () => {
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const [w, h] of [
      [390, 800],
      [320, 568],
      [1280, 900],
    ])
      await verify(browser, w, h);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
