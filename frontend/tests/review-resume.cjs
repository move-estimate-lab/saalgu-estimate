// Pre-existing local test state only. The booking and consultation actions
// themselves are never selected. Block every write except a price preview.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { ORIGIN, PW, WK, CHROME, SHOTS } = process.env;
assert.equal(process.env.REVIEW_ONLY, '1');
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));
const record = {
  size: '11~20평',
  type: '포장이사',
  staff: '필요해요',
  date: '2099-04-22',
  a0: '가상출발지',
  f0: '3',
  way0: '엘리베이터',
  a1: '가상도착지',
  f1: '4',
  way1: '엘리베이터',
  distance: { source: 'manual', km: 15, from: '가상출발지', to: '가상도착지' },
  inventory: [{ name: '의자', count: 3 }],
  largeItemStatus: '목록이 전부예요',
  looseItemStatus: '없어요',
};

async function resume(browser, size, contact) {
  const [width, height] = size.split('x').map(Number);
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  const blocked = [];
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(5900);
  await p.route('**/*', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/api/preview' || (req.method() === 'GET' && !url.pathname.startsWith('/api/')))
      return route.continue();
    blocked.push(url.pathname);
    return route.abort();
  });
  try {
    await p.goto(ORIGIN);
    await p.addInitScript(
      ({ record, contact }) => {
        if (window !== window.top || sessionStorage.getItem('hasFixture')) return;
        sessionStorage.setItem('hasFixture', '1');
        const visit = { id: 'review', run: 'fixture' };
        history.replaceState(visit, '');
        sessionStorage.setItem(
          'progressDraft.chat',
          JSON.stringify({
            ...visit,
            d: record,
            pages: { review: { s: 5, contacting: contact } },
          }),
        );
      },
      { record, contact },
    );
    const preview = p.waitForResponse((r) => r.url().endsWith('/api/preview') && r.ok());
    await p.reload();
    const q = (await (await preview).json()).quote;
    assert(q.fixedAmount > 1, JSON.stringify(q));
    const shot = async (name) => {
      if (!SHOTS) return;
      mkdirSync(SHOTS, { recursive: true });
      await p.screenshot({ path: join(SHOTS, size + '-' + name + '.png') });
    };
    if (contact.amount === 1) {
      const back = p.getByRole('button', { name: '견적 다시 확인', exact: true });
      await p.getByRole('heading', { name: '현재 견적을 다시 확인해 주세요' }).waitFor();
      await back.waitFor();
      assert.equal(await p.getByText(/1만 원으로 예약/).count(), 0);
      await shot('changed');
      await back.tap();
      const booking = p.getByRole('button', { name: '예약하기', exact: true });
      await booking.waitFor();
      assert.equal(+(await booking.getAttribute('data-value')), q.fixedAmount);
      await p.getByRole('heading', { name: '고정 견적', exact: true }).waitFor();
      await p.getByRole('button', { name: '상담받기', exact: true }).waitFor();
      await shot('latest');
    } else {
      await p.getByRole('button', { name: '이름 입력하기', exact: true }).waitFor();
      const title = p.locator('.contact-title');
      if (contact === true) assert.equal(await title.count(), 0);
      else {
        assert((await title.innerText()).includes(q.fixedAmount + '만 원으로 예약을 신청'));
        await p.getByText('예약금과 배차는 별도로 확인해요.').waitFor();
        await shot('matched');
      }
    }
    assert.deepEqual(blocked, []);
    assert.deepEqual(errors, []);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    return q.fixedAmount;
  } catch (e) {
    console.error(size, contact, blocked, errors, (await p.locator('body').innerText()).slice(0, 260));
    if (SHOTS) await p.screenshot({ path: join(SHOTS, size + '-failure.png') });
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({
    executablePath: WK || CHROME,
  });
  try {
    for (const size of (process.env.SIZES || '320x480,390x800,1440x900').split(',')) {
      const amount = await resume(browser, size, { amount: 1 });
      await resume(browser, size, { amount });
      await resume(browser, size, true);
      console.log('PASS', size, 'stale price return, matching price, consultation recovery, no intake');
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
