// Retired bookmarks and earlier progress keys resume in the conversation.
// The old presentation is never loaded, and no real contact request is sent.
const assert = require('node:assert/strict');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function localContext(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
    isMobile: true,
    hasTouch: true,
  });
  context.setDefaultTimeout(5500);
  const rejected = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (
      url.origin !== new URL(ORIGIN).origin ||
      (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview')
    ) {
      rejected.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  return { context, rejected };
}
async function resume(browser, legacy) {
  const { context, rejected } = await localContext(browser);
  try {
    const page = await context.newPage();
    await page.goto(new URL(legacy ? '/?view=form' : '/', ORIGIN).href);
    const question = (name) => page.locator('[data-chat-question="' + name + '"]');
    assert.equal(await question('size').getByRole('heading').innerText(), '지금 집은 몇 평인가요?');
    await question('size').locator('.truck').tap();
    await page.locator('#chatStreet').fill('예시길 100');
    await page.locator('#chatStreet').press('Enter');
    const unit = page.locator('[data-unit-address]');
    await unit.fill('902호');
    if (legacy) {
      // Simulate an older tab with the same visit and only the pre-migration keys.
      await page.evaluate(() => {
        for (const [storage, key] of [
          [sessionStorage, 'progressDraft'],
          [localStorage, 'saalgu.recent.1'],
        ]) {
          const value = storage.getItem(key + '.chat');
          if (!value) throw Error('No draft to migrate');
          storage.setItem(key, value);
          storage.removeItem(key + '.chat');
        }
      });
    }
    await page.reload();
    await question('unit0').waitFor();
    assert.equal(await unit.inputValue(), '902호');
    await unit.press('Enter');
    await question('address1').waitFor();
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto(ORIGIN);
    await fresh.locator('[data-tool=recent]').tap();
    await fresh.locator('[data-chat-question=address1]').waitFor();
    assert.match(await fresh.locator('[data-chat-reply=address0]').innerText(), /예시길 100/);
    assert.match(await fresh.locator('[data-chat-reply=unit0]').innerText(), /902호/);
    assert.deepEqual(rejected, []);
  } finally {
    await context.close();
  }
}

// Do not rely on pagehide firing when leaving the contact form. A second
// tab should immediately see the review, and own its own later changes.
async function latestVisit(browser) {
  const { context, rejected } = await localContext(browser);
  const current = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('saalgu.recent.1.chat')));
  const save = async (page) => {
    await page.getByRole('button', { name: '이 기기에 저장', exact: true }).tap();
    await page.locator('.review-answers [data-tool=savedLibrary]').waitFor();
  };
  const open = async () => {
    const tab = await context.newPage();
    await tab.goto(ORIGIN);
    await tab.getByRole('button', { name: '견적 다시 보기', exact: true }).tap();
    await tab.locator('.review-answers').waitFor();
    return tab;
  };
  try {
    const first = await context.newPage();
    await first.goto(ORIGIN);
    for (const value of ['11~20평', '포장이사']) await first.locator('[data-value="' + value + '"]').tap();
    for (const action of ['deferDate', 'deferOrigin', 'pending', 'confirmChatItems'])
      await first
        .locator('[data-act=' + action + ']:visible')
        .first()
        .tap();
    await first.getByRole('button', { name: '없어요', exact: true }).tap();
    await first.locator('[data-act=contactSection]').tap();
    await first.locator('[data-person=name]').fill('검증용 연락처');
    await first.goBack();
    await save(first);
    const previous = await current(first);
    assert(!previous.contacting);
    assert(!JSON.stringify(previous).includes('검증용 연락처'));
    const second = await open();
    await second.locator('.review-answers [data-tool=inventory]').tap();
    await second.locator('[data-item-icon=책상]').tap();
    await second.getByRole('button', { name: '잘 모르겠어요 · 바로 담기' }).tap();
    await second.locator('[data-tool=confirmItems]').tap();
    await save(second);
    const updated = await current(second);
    assert.notEqual(updated.run, previous.run);
    assert.equal(updated.data.inventory[0].name, '책상');
    await first.bringToFront();
    await first.goBack();
    await first.waitForTimeout(275);
    assert.equal((await current(first)).run, updated.run);
    await first.close();
    assert.equal((await current(second)).run, updated.run);
    await second.close();
    const returned = await open();
    assert.match(await returned.locator('.review-answers').innerText(), /책상/);
    const plans = await returned.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1')));
    assert.equal(plans.length, 2);
    assert(!JSON.stringify(plans).includes('검증용 연락처'));
    assert.equal(plans[0].data.inventory[0].name, '책상');
    assert.equal(plans[1].data.inventory?.length || 0, 0);
    assert.deepEqual(rejected, []);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    await resume(browser, false);
    await resume(browser, true);
    await latestVisit(browser);
    console.log('Back from contact, two tabs, separate saved estimates and excluded guest name passed');
    console.log('주소와 호수를 현재 탭 및 이전 버전의 초안에서 대화로 복원');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
