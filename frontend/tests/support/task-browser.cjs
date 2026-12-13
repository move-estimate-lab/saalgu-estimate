// Exercise an unsubmitted estimate in a fresh browser context. Navigation here is
// restricted to visible labels and real taps. Check the complete estimate only
// after the person's task ends, never as a hint for what to press.
const { visibleScreen } = require('./visible-screen.cjs');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

async function runTask(browser, { url, scenario, viewport, out }) {
  const id = ['chat', scenario.id, viewport.width, viewport.height].join('-');
  const result = {
    id,

    profile: scenario.id,
    viewport,
    engine: browser.browserType().name(),
    actions: [],
    errors: [],
    status: 'incomplete',
  };
  const ctx = await browser.newContext({
    viewport,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    serviceWorkers: 'block',
    isMobile: viewport.width < 800,
    hasTouch: true,
  });
  assert(['127.0.0.1', 'localhost'].includes(url.hostname));
  if (process.env.WITHOUT_UUID === '1') {
    await ctx.addInitScript(() => Object.defineProperty(Crypto.prototype, 'randomUUID', { value: undefined }));
  }
  ctx.setDefaultTimeout(4500);
  const frames = [];
  let page;
  const shot = async (label) => {
    if (out) await page.screenshot({ path: join(out, id + '-' + label + '.png'), scale: 'css' });
  };
  const record = async (stage) => {
    await page.waitForTimeout(275);
    const frame = await page.evaluate(visibleScreen);
    frames.push({ stage, ...frame });
    if (['dateOptions', 'afterRoute', 'recall', 'weight', 'loose', 'afterEdit'].includes(stage))
      await shot(stage);
    if (frame.clipped) result.errors.push('overflow at ' + stage);
    if (!result.price && /\d+\s*만\s*원/.test(frame.text)) {
      result.price = {
        stage,
        tap: result.actions.length,
        qualified: /기준|별도|미반영|직선|미포함|추가비|미정|따라/.test(frame.text),
      };
    }
    return frame;
  };
  // AssertionError also has an expected property. Only an intentional
  // stop from this particular journey may skip error recording.
  const stopped = new Error('The required action is not visible');
  async function stop(kind, stage) {
    result.status = kind;
    result.blocked = stage;
    await shot('stop');
    throw stopped;
  }
  async function see(stage, pattern) {
    if (!pattern.test((await record(stage)).text)) return stop('not-visible', stage);
  }
  async function hit(stage, pattern, field = false, after) {
    const { controls, text } = await record(stage);
    if (after && !after.test(text)) return stop('not-visible', stage);
    const options = controls.filter((c) => c.field === field && pattern.test(c.text));
    const option = after ? options.sort((a, b) => b.y - a.y)[0] : options[0];
    if (!option) return stop('not-visible', stage);
    assert(
      !/(예약|결제|신청|요청)하기|전화 걸기$|상담번호 받기$|신청 완료/.test(option.text),
      'intake is out of scope',
    );
    result.actions.push({ stage, label: option.text });
    await page.touchscreen.tap(option.x, option.y);
  }
  async function input(stage, pattern, text, enter = true) {
    await hit(stage, pattern, true);
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.insertText(text);
    if (enter) await page.keyboard.press('Enter');
  }
  // Icon-only send buttons have a visible control but no printed label.
  async function icon(stage, label) {
    await record(stage);
    const target = page.getByRole('button', { name: label, exact: true });
    const rect = await target.boundingBox();
    if (!rect) return stop('not-visible', stage);
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    if (!(await target.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), { x, y })))
      return stop('not-visible', stage);
    result.actions.push({ stage, label });
    await page.touchscreen.tap(x, y);
  }
  async function back() {
    await page.goBack();
    await page.waitForTimeout(150);
  }
  async function reload() {
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
  }
  async function start() {
    page = await ctx.newPage();
    page.on('pageerror', (e) => result.errors.push(e.message.slice(0, 180)));
    await page.goto(url.href);
    await page.evaluate(() => document.fonts.ready);
  }
  async function revisit() {
    await page.close();
    await start();
  }
  async function resume() {
    await revisit();
    await hit('resume', /이어서 작성하기|견적 다시 보기/);
  }
  async function finish({ facts = [], absent = [], observations = [] } = {}) {
    const frame = await record('review');
    await shot('review');
    if (!/예상 이사 비용|방식별 예상 비용|상세·비교/.test(frame.text)) return stop('not-visible', 'review');
    result.review = true;
    result.saveVisible = frame.controls.some((c) => /이 기기에 저장|저장함|견적 저장|저장됨|저장하기/.test(c.text));
    const body = page.locator('.review-answers');
    const summary = (await body.innerText()).replace(/\s+/g, ' ');
    result.summary = summary;
    result.facts = facts.map(([label, re]) => ({
      label,
      recorded: re.test(summary),
      firstView: re.test(frame.text),
    }));
    result.observations = observations.map(([label, re]) => ({ label, recorded: re.test(summary) }));
    result.unexpected = absent.filter(([, re]) => re.test(summary)).map(([label]) => label);
    const missing = result.facts.filter((f) => !f.recorded);
    result.status = missing.length || result.unexpected.length ? 'incomplete' : 'passed';
  }
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== url.origin) return route.abort();
    if (u.pathname.startsWith('/api/') && u.pathname !== '/api/preview') {
      result.errors.push(u.pathname);
      return route.abort();
    }
    return route.continue();
  });
  try {
    if (out) mkdirSync(out, { recursive: true });
    await start();
    await scenario.run({
      hit,
      icon,
      input,
      record,
      resume,
      revisit,
      shot,
      finish,
      back,
      reload,
      see,
    });
    if (!result.review) await finish();
    // Inspect the test context only after navigation is finished.
    if (result.review && out && process.env.COLLECT_CONDITIONS === '1') {
      // Synthetic contexts only. Project the condition contract, not the session,
      // saved plans, customer contacts, photos, or tool drafts.
      const { estimateConditions } = require('@move-estimate-lab/quote-domain/estimate-record');
      const estimate = await page.evaluate(() => JSON.parse(sessionStorage.getItem('progressDraft.chat'))?.d);
      assert(estimate?.size, 'No active estimate after ' + id);
      writeFileSync(join(out, id + '.conditions.json'), JSON.stringify(estimateConditions(estimate)));
    }
    if (scenario.checkVersions) {
      const versions = await page.evaluate(() => JSON.parse(localStorage.getItem('saalgu.plans.1') || '[]'));
      scenario.checkVersions(versions);
    }
  } catch (error) {
    if (error !== stopped) {
      result.status = 'failed';
      result.errors.push(String(error).slice(0, 190));
      await shot('error').catch(() => {});
    }
  } finally {
    await ctx.close();
  }
  result.taps = result.actions.length;
  if (out) writeFileSync(join(out, id + '.json'), JSON.stringify({ ...result, frames }, null, 2));
  return result;
}
module.exports = { runTask };
