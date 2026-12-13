const { openCargo, finishCargo } = require('./add-cargo.cjs');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { addCargo } = require('./add-cargo.cjs');
const { continueCarryDetails } = require('./carry-steps.cjs');
const { ORIGIN, PW, CHROME, WK, SHOTS } = process.env;
assert(['127.0.0.1', 'localhost'].includes(new URL(ORIGIN).hostname));

// A blank field that was never visited and a deliberate "아직 미정" have
// different handoff semantics. Check both on the estimate before any submission.
async function tripAnswers(page, { undecided = false } = {}) {
  const time = page.getByRole('textbox', { name: '희망 픽업 시간', exact: true });
  await time.fill('오전 9시');
  if (undecided) await time.clear();
  const answer = undecided ? 'later' : 'no';

  const command = undecided ? 'skipTripText' : 'sendTripText';
  await page.locator('[data-chat-question=pickupTime] [data-act=' + command + ']').tap();
  await page.locator('[data-chat-question=ride] [data-value=' + answer + ']').tap();
}

async function complete(browser, van) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(6000);
  const errors = [],
    checkpoints = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const variant = 'chat' + '-' + (van ? 'van' : 'packing');
  await p.addInitScript(() => {
    window.userTaps = 0;
    document.addEventListener(
      'click',
      (e) => {
        if (e.isTrusted) window.userTaps++;
      },
      true,
    );
  });
  const el = (q) => p.locator(q + ':visible').first();
  const tap = (q) => el(q).tap();
  const act = (k) => tap('[data-act=' + k + ']');
  async function observe(key) {
    const info = await p.evaluate(() => {
      const question = document.querySelector('#chat-question');
      const last = document.querySelector('ol[aria-label="직전 답변"] li > div');
      const visible = (e) => {
        const r = e?.getBoundingClientRect();
        return !!r && r.top >= 50 && r.bottom < innerHeight - 65;
      };
      return {
        taps: window.userTaps,
        prompt: question?.textContent,
        promptVisible: visible(question),
        lastVisible: visible(last),
        overflow: document.documentElement.scrollWidth > innerWidth,
        y: Math.round(scrollY),
      };
    });
    checkpoints.push({ key, ...info });
    assert(!info.overflow);
    if (SHOTS) await p.screenshot({ path: SHOTS + '/' + variant + '-' + key + '.png', scale: 'css' });
  }
  async function address(index) {
    const address = index ? '서울 서대문구 연희로 48' : '서울 마포구 월드컵로 120';

    const input = el('#chatStreet');
    await input.fill(address);
    // Measure the visible button. A keyboard send can
    // dispatch an untrusted click that the tap counter intentionally ignores.
    await act('sendChatStreet');

    await el('[data-unit-address]').fill(index ? '503호' : '201호');
    if (van) {
      await act('continueVanAddress');
      return;
    }
    await p.getByRole('button', { name: '상세주소 보내기', exact: true }).tap();
    await el('#floorValue').waitFor();
    await act('showCarry');
    if (!index) await observe('carry');
    await act('liftRide');
    await continueCarryDetails(p);
  }
  try {
    await p.goto(ORIGIN);
    await observe('first');
    if (van) {
      await tap('.truck');
      await address(0);
      await address(1);
      await observe('scope');
      await tap('[data-act=vanOption][data-value=vehicle]');
    } else {
      await tap('[data-value="11~20평"]');
      await tap('[data-value=포장이사]');
      if (await el('#staffChoices[data-layout=question] [data-key=staff]').isVisible())
        await tap('[data-key=staff][data-value=필요해요]');
      await act('addStorage');
      await observe('storage');
      assert(await el('[data-chat-form=storage]').isVisible());
      assert.equal(await p.getByRole('button', { name: '보관 없이 당일 이사로 변경' }).count(), 0);
      assert.equal(await p.locator('[data-field=pickupDate]').count(), 0);
      await act('storeToday');

      await el('[data-chat-question=pickupDate]').waitFor();
      assert.equal(await p.locator('#dateValue').count(), 0);

      await el('[data-field=pickupDate]').tap();
      await p.locator('[data-tool=day]:enabled').last().tap();
      await tap('[data-tool=applyDay]');
      await tap('[data-chat-question=pickupTime] [data-act=skipTripText]');
      await tap('[data-chat-question=deliveryTime] [data-act=skipTripText]');

      await address(0);
      await address(1);
    }
    await openCargo(p);
    await addCargo(p, '책상');
    await finishCargo(p);
    if (!van) {
      assert.equal(await p.getByRole('textbox', { name: '잔짐 예상 박스 수' }).count(), 0);
      await p.getByRole('button', { name: '큰 짐은 이게 전부예요' }).tap();

      const count = p.getByRole('textbox', { name: '잔짐 예상 박스 수' });
      await count.fill('4');
      assert.equal(await p.locator('.inventory-items').count(), 0);
    }
    await observe('inventory');
    if (!van) await act('finishPackingInventory');
    if (van) {
      await tap('#dateValue');
      await p.locator('[data-tool=day]:enabled').last().tap();
      await tap('[data-tool=applyDay]');
      await tripAnswers(p);
    }
    await el('.review-answers').waitFor();
    const review = await el('.review-answers').innerText();
    for (const word of ['월드컵로 120', '연희로 48', '책상']) assert(review.includes(word), word);
    if (!van) assert(review.includes('4박스'));
    else {
      assert(review.includes('희망 픽업 · 오전 9시'));
      assert(review.includes('트럭 동승 · 따로 이동'));
    }
    await observe('review');
    {
      assert.deepEqual(errors, []);
      console.log(variant, JSON.stringify(checkpoints));
      return { review };
    }
  } catch (e) {
    console.error(
      variant,
      (await p.locator('main').innerText()).slice(-1300),
      await p.locator('.dock-step').allTextContents(),
      errors,
      JSON.stringify(checkpoints),
    );
    throw e;
  } finally {
    await p.close();
  }
}
async function undecided(browser, van) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(6000);
  const tap = (selector) =>
    p
      .locator(selector + ':visible')
      .first()
      .tap();
  const act = (name) => tap('[data-act=' + name + ']');
  try {
    await p.goto(ORIGIN);
    await tap(van ? '.truck' : '[data-value="11~20평"]');
    if (!van) {
      await tap('[data-value=포장이사]');
      if (await p.locator('#staffChoices[data-layout=question] [data-key=staff]:visible').count())
        await tap('[data-key=staff][data-value="상담 후 결정"]');
      await act('deferDate');
    }
    await act('deferOrigin');
    await act('pending');
    if (van) await tap('[data-act=vanOption][data-value=vehicle]');

    const items = p.locator('[data-chat-question=cargo] [data-act=addChatItems]');
    await items.waitFor();
    await p.reload();
    await items.waitFor();

    await act(van ? 'cargoDone' : 'finishPackingInventory');
    if (van) {
      await act('continueTrip');
      await tripAnswers(p, { undecided: true });
    }
    const review = await p.locator('.review-answers').innerText();
    assert(review.includes('미정') && review.includes('짐 목록'));
    if (van) {
      assert(review.includes('희망 픽업 시간 · 미정'));
      assert(review.includes('트럭 동승 · 미정'));
      assert(!review.includes('오전 9시'));
    }
    console.log('chat', van ? 'van' : 'packing', '미정 진행 및 견적 확인');
    return review;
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
    await Promise.all(
      [false, true].map(async (van) => {
        await complete(browser, van);
        await undecided(browser, van);
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
