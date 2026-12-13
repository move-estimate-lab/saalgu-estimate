// Failed reads must keep the access code and offer the right recovery action.
// Fulfil every read locally: the code is synthetic, no link is issued or consumed.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { ORIGIN, WK, CHROME, PW, SHOTS } = process.env;
const origin = new URL(ORIGIN);
assert(['localhost', '127.0.0.1'].includes(origin.hostname));

async function verify(browser, width, family) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 800 },
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const responses = [
    (route) => route.fulfill({ json: { denied: true } }),
    (route) => route.abort(),
    (route) => route.fulfill({ body: 'Unreadable data', contentType: 'application/json' }),
    (route) => route.fulfill({ json: { kind: 'family', data: { ...family, quote: {} } } }),
    (route) => route.fulfill({ json: { kind: 'family', data: family } }),
  ];
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin.origin) return route.abort();
    if (url.pathname === '/api/read' && responses.length) return responses.shift()(route);
    if (url.pathname.startsWith('/api/')) {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    await page.goto(origin.origin + '/#open=synthetic');
    const code = page.locator('#unlock input');
    const action = page.locator('#unlock button');
    const note = page.locator('#accessNote');
    await action.waitFor();
    const top = async () => Math.round((await action.boundingBox()).y);
    const original = await top();
    await action.tap();
    assert.equal(await code.getAttribute('aria-invalid'), 'true');
    await code.fill('111111');
    await action.tap();
    await page.locator('#unlock input[aria-invalid=true]').waitFor();
    assert.match(await note.innerText(), /번호/);
    assert.equal(await top(), original);
    await code.fill('222222');
    assert.equal(await note.innerText(), '');
    for (let attempt = 0; attempt < 3; attempt++) {
      await Promise.all([
        page.waitForRequest((request) => new URL(request.url()).pathname === '/api/read'),
        action.tap(),
      ]);
      await page.waitForFunction(() => {
        const button = document.querySelector('#unlock button');
        return button && !button.disabled && button.innerText.includes('다시 시도');
      });
      assert.equal(await code.inputValue(), '222222');
      assert.equal(await code.getAttribute('aria-invalid'), null);
      assert.doesNotMatch(
        await note.innerText(),
        /fetch|NetworkError|Load failed|SyntaxError|JSON|Unreadable|undefined/i,
      );
      assert.equal(await top(), original);
      if (SHOTS && !attempt)
        await page.screenshot({ path: join(SHOTS, 'link-retry-' + width + '.png'), scale: 'css' });
    }
    await action.tap();
    await page.locator('.price-card').waitFor();
    assert.match(await page.locator('main').innerText(), /11~20평/);
    assert.equal(responses.length, 0);
    assert.deepEqual(errors, []);
    console.log(width, '잘못된 접근 번호, 연결 실패, 손상된 견적, 같은 번호로 다시 열기');
  } finally {
    await page.close();
  }
}

(async () => {
  const { priceEstimate } = await import('@move-estimate-lab/quote-domain');
  const family = { size: '11~20평', service: '포장이사', date: '' };
  family.quote = priceEstimate({ size: family.size, type: family.service });
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const width of [320, 390]) await verify(browser, width, family);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
