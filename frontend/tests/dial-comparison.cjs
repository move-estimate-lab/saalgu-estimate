// Local consented handoff only. No consultation request, reservation or payment.
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { staffLogin } = require('./dial-handoff.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;
assert(['localhost', '127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function verify(browser, van) {
  const customer = await browser.newPage({ viewport:{ width:320, height:568 }, isMobile:true, hasTouch:true });
  const staff = await browser.newPage({ viewport:{ width:1080, height:760 } });
  const errors = [];
  const tap = action => customer.locator('[data-act="'+action+'"]:visible').first().tap();
  for (const page of [customer, staff]) {
    page.setDefaultTimeout(7000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname.startsWith('/api/') && !/^\/api\/(preview|staff|dial-(issue|current|revoke|read|active))$/.test(url.pathname)) {
        errors.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
  }
  try {
    await customer.goto(ORIGIN);
    if (van) {
      await customer.locator('.truck').tap();
    } else {
      await tap('unknown');
      await customer.locator('[data-key=type][data-value="상담 후 결정"]').tap();
      await tap('deferDate');
    }
    await tap('deferOrigin');
    await tap('pending');
    if (van) {
      await customer.locator('[data-act=vanOption][data-value=unsure]').tap();
      await tap('cargoDone');
      await tap('deferDate');
      await tap('skipTripText');
      await customer.locator('[data-act=answerRide][data-value=later]').tap();
    } else await tap('finishPackingInventory');
    const option = customer.locator('.review-rates .rate-choice');
    await option.first().waitFor();
    const prices = await option.evaluateAll(rows => rows.map(el =>
      [el.querySelector('span').innerText, el.querySelector('strong').innerText]));
    assert.equal(prices.length, 3);
    await tap('quickDial');
    await customer.locator('#shareDial').check();
    await tap('shareDial');
    const code = customer.locator('.ticket strong');
    const value = (await code.innerText()).replace(/\s/g,'');
    try {
      await staffLogin(staff);
      await staff.locator('#code').fill(value);
      await staff.locator('#lookupTicket [type=submit]').click();
      await staff.getByText('고객이 전달한 내용').waitFor();
      const notes = staff.locator('#deskResult');
      const text = await notes.innerText();
      for (const [label, price] of prices) assert(text.includes(label + ' ' + price), label);
      const deferred = notes.locator('.follow-up').filter({hasText:'미정으로 남은 항목'});
      const items = await deferred.innerText();
      assert(items.includes(van ? '용달 운반 범위' : '이사 방식'));
      assert.match(items,/짐의 종류와 양/);
      if (van) {
        assert.match(items, /트럭 동승 여부/);
        assert.doesNotMatch(text, /포장 범위|따로 이동/);
      }
      assert.doesNotMatch(text, /방식 선택 후 계산|출발지\s*출발지 미정/);
      if (van) {
        assert.match(text, /희망 픽업 시간 · 미정/);
        assert.doesNotMatch(items, /희망 픽업 시간/);
      }
      if (SHOTS) {
        mkdirSync(SHOTS, { recursive:true });
        await staff.screenshot({path:SHOTS+(van?'/van':'/house')+'.png',mask:[staff.locator('#code')],maskColor:'#e9eaef'});
      }
    } finally {
      await tap('revoke');
      await code.waitFor({state:'hidden'});
    }
    await staff.getByText(/번호가 맞는지/).waitFor();
    assert.deepEqual(errors,[]);
    console.log(van ? '용달' : '집 이사', '보류한 조건, 비교 금액 세 개, 직원 조회 및 폐기 확인');
  } finally {
    await customer.close();
    await staff.close();
  }
}
(async () => {
  const browser = await require(PW||'playwright')[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try { for (const van of [true,false]) await verify(browser,van); }
  finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
