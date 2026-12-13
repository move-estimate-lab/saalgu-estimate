// The API fixture and all links belong to this disposable local server.
const assert = require('node:assert/strict');
const { ORIGIN, PW, WK, CHROME } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 780 },
      isMobile: true,
      reducedMotion: 'reduce',
    });
    context.setDefaultTimeout(7000);
    const errors = [];
    context.on('page', (page) => page.on('pageerror', (error) => errors.push(error.message)));
    const customer = await context.newPage();
    await customer.goto(ORIGIN);
    const act = (name) =>
      customer
        .locator('[data-act="' + name + '"]:visible')
        .first()
        .click();
    await customer.locator('.truck').click();
    await act('quickDial');
    await customer.locator('#shareDial').check();
    await act('shareDial');
    const code = (await customer.locator('.ticket strong').innerText()).replace(/\s/g, '');
    assert.match(code, /^\d{6}$/);
    const desk = await browser.newPage();
    await require('./dial-handoff.cjs').staffLogin(desk);
    await desk.locator('#code').fill(code);
    await desk.locator('#lookupTicket button').click();
    await desk.getByText('고객이 전달한 내용').waitFor();
    assert.match(await desk.locator('#deskResult').innerText(), /이사 계획/);
    await act('revoke');
    await desk.getByText('번호가 맞는지, 만료되었는지 확인해 주세요.').waitFor();
    await desk.close();
    await customer.locator('.sheet-close:visible').first().click();
    await customer.locator('[data-tool=more]:visible').first().click();
    await customer.locator('[data-tool=pauseMenu]').click();
    await act('pause');
    await customer.locator('.paused-page').waitFor();
    await act('resume');
    await customer.locator('.paused-page').waitFor({ state: 'hidden' });
    assert(await customer.locator('main[data-step]').isVisible());
    const post = (path, data) =>
      customer.evaluate(
        async ({ path, data }) => {
          const response = await fetch('/api/' + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          if (!response.ok) throw new Error(path + ' ' + response.status);
          return response.json();
        },
        { path, data },
      );
    const data = { size: '11~20평', type: '포장이사', dateDeferred: true, staff: '필요해요' };
    const { quote } = await post('preview', { conditions: data });
    for (const kind of ['family', 'resume']) {
      const link = await post('link', {
        kind,
        data: kind === 'family' ? { size: data.size, service: data.type, date: '', quote } : data,
      });
      const recipient = await context.newPage();
      try {
        await recipient.goto(ORIGIN + '/#open=' + link.token);
        await recipient.locator('#unlock input').fill(link.pin);
        await recipient.locator('#unlock button').click();
        if (kind === 'family') {
          await recipient.getByRole('heading', { name: '가족과 보는 예상 비용' }).waitFor();
          assert.match(await recipient.locator('main').innerText(), /11~20평/);
        } else {
          await recipient.getByRole('heading', { name: '이 기기에서 이어서 작성' }).waitFor();
          await recipient.reload();
          await recipient.locator('[data-tool=import]').click();
          await recipient.waitForURL('**/?import=*');
          await recipient.locator('main[data-step]').waitFor();
          assert.equal((await post('read', { token: link.token, pin: link.pin })).denied, true);
        }
      } finally {
        await post('revoke', { token: link.token, revoke: link.revoke });
        await recipient.close();
      }
    }
    assert.deepEqual(errors, []);
    console.log('전화 인계·다른 탭에서 폐기 반영, 작성 중지·재개, 가족 공유·일회용 이어쓰기 통과');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
