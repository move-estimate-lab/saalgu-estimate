// Observational mobile usability probe. No action uses a hidden name, selector,
// scrollIntoView, force click, or a click against an element outside the screen.
// A missed button ends that attempt. It is evidence to review, not a test retry.
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS, ALTERNATIVE, SURFACES, PROFILES, WIDTHS } = process.env;
const primaryProfiles = ['unknown','rush','one','omission','known-size','prompted','price','keep','offer','repair','no-plan','unsure-desk','origin-only','unsure-repair'];
const base = { C:ORIGIN+'/', D:ALTERNATIVE };
const variants = SURFACES?.split(',') || ['C'];
for (const key of variants) assert(['localhost','127.0.0.1'].includes(new URL(base[key]).hostname));
mkdirSync(SHOTS, {recursive:true});
const {visibleScreen} = require('./support/visible-screen.cjs');

class JourneyStop extends Error {}

async function run(browser, variant, profile, van, width) {
  const height=Number(process.env.HEIGHT || (width===320?568:800));
  const id = [variant,van?'van':'pack',profile,width].join('-');
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<800,
    hasTouch:true,locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  let page=await ctx.newPage();
  page.setDefaultTimeout(5000);
  const result={id,variant,profile,van,width,height,actions:[],frames:[],network:[],errors:[],status:'stopped'};
  const url=base[variant], alt=variant==='D';
  result.engine=WK?'webkit':'chromium';
  const where=new URL(url).origin;
  await ctx.route('**/*', route=>{
    const r=route.request(), u=new URL(r.url());
    if(u.origin!==where) return route.abort();
    if(u.pathname.startsWith('/api/') && !['/api/draft','/api/preview'].includes(u.pathname)) {
      result.network.push(u.pathname);return route.abort();
    }
    return route.continue();
  });
  page.on('pageerror',e=>result.errors.push(e.message));
  const shot=label=>page.screenshot({path:join(SHOTS,id+'-'+label+'.png'),scale:'css'});
  const inspect=async stage=>{
    await page.waitForTimeout(265);
    const frame=await page.evaluate(visibleScreen);
    frame.stage=stage;
    if(result.priceAt === undefined && /[0-9]+\s*만\s*원/.test(frame.text)) {
      result.priceAt=result.actions.length;
      result.priceStage=stage;
      result.priceFacts={
        basis:/기준|미포함|별도|미반영|직선 약|도로 약|지도 경로|직접 입력 [0-9]|따라/.test(frame.text),
        missing:/[가-힣] 미반영|미포함|별도|따라|미정|기준/.test(frame.text),
      };
    }
    result.frames.push(frame);
    if(['receipt','options','origin','scope','schedule','cargo','size','check','reminder','originHow','originFloor','ride','destinationNote','resume','lastScreen'].includes(stage))
      await shot(stage==='options' && profile==='pass' && frame===result.frames.at(-1) && result.lastOptions!==undefined?'postScroll':stage);
    if(['price','offer'].includes(profile) && result.priceAt !== undefined) {
      result.status='price';
      await shot('price');
      throw new JourneyStop('가격 확인 후 자발적 종료');
    }
    return frame;
  };
  const stop=async stage=>{
    result.status='stopped';
    result.blocked=stage;
    await shot('stop');
    throw new JourneyStop(stage);
  };
  const choose=async(stage,re,field=false)=>{
    const frame=await inspect(stage);
    const button=frame.controls.find(b=>b.field===field && re.test(b.text));
    if(!button) return stop(stage);
    if(/신청하기|상담 신청$|예약하기|결제하기/.test(button.text)) throw Error('intake is out of scope');
    result.actions.push({stage,label:button.text});
    await page.touchscreen.tap(button.x,button.y);
  };
  // Direct entry only when prompted, no looking up a secondary menu. A keyboard
  // return is allowed, not automation's fill() which scrolls an input into view.
  const street=async (side,address)=>{
    await choose(side+'Street',/동네나 주소|예.*역삼동/,true);
    await page.keyboard.insertText(address);
    await page.keyboard.press('Enter');
    await choose(side+'Unit',/건너뛰기/);
    if(van)return;
    await choose(side+'Floor',/층수는 아직 미정/);
    await choose(side+'How',/상담 후 결정/);
    await choose(side+'Note',/전할 말 없어요/);
  };
  const rememberWasher=async view=>{
    // One-item vans have no household reminder. Exercise a customer who
    // remembers another item on seeing the labelled tile, and record it separately.
    const prompt = /세탁기(?:·[가-힣]+)*도 (?:함께 )?옮기세요/.test(view.text);
    if (prompt) result.reminder = true;
    if (!prompt) {
      if (!van || alt || profile !== 'omission' || !view.controls.some(c => c.text === '세탁기')) return;
      result.recalledFromTile = true;
    }
    if(profile!=='omission' || result.actions.some(a=>a.stage==='washer'))return;
    if(view.controls.some(c=>c.text.includes('더 담을'))) await choose('return',/더 담을/);
    await choose('washer',/^세탁기$/);
    if(alt)return;
    await choose('washerSize',/잘 모르겠어요/);
    const updated=await inspect('secondItem');
    if(updated.controls.some(c=>c.text==='담기')) await choose('addWasher',/^담기$/);
  };
  async function revisit() {
    await page.close();
    page=await ctx.newPage();
    page.on('pageerror',e=>result.errors.push(e.message));
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    await choose('resume',alt?/이어보기/:/견적 다시 보기/);
    const after=await inspect('resumeEstimate');
    if(!/내 이사 견적|예상 견적서|예상 이사 비용|방식별 예상 비용/.test(after.text)) return stop('재방문');
    await shot('reopened');
    result.reopened=true;
  }
  const receipt=async()=>{
    const view=await inspect('receipt');
    const ready=alt ? /예상 견적서/.test(view.text) : /신청 내용|상세·비교|예상 이사 비용|방식별 예상 비용/.test(view.text);
    if(!ready)return stop('견적서 첫 화면');
    const schedule=result.frames.find(f=>f.stage==='schedule');
    result.visibleSizeAtDate=!van && !!schedule && /[0-9]평 수정/.test(schedule.text);
    result.reviewTaps=result.actions.length;
    result.status='review';
    result.autoSaved=/임시 저장/.test(view.text);
    result.firstView={
      save:view.controls.some(c=>c.text.includes('저장')),
      directSave:view.controls.some(c=>/^(견적 저장|저장하기|이 기기에 저장)$/.test(c.text)),
      manualEdits:view.controls.filter(c=>/(입력|추가|수정|날짜 선택)/.test(c.text)).map(c=>c.text.slice(0,25)),
      desk:view.controls.some(c=>c.text.includes('짐 목록') && c.text.includes('책상')),
      items:view.controls.some(c=>/짐 (목록|추가)|짐을 골라|옮길 짐/.test(c.text)),
      pending:/미정|확인 필요|미포함|별도|아직|미입력/.test(view.text),
      edit:view.controls.some(c=>c.text.includes('수정')),
      requests:/연락처|개인정보/.test(view.text),
    };
    // Ground truth only AFTER the simulated person has stopped interacting.
    // Do not feed off-screen text back to the decision function.
    const content=await page.locator(alt?'body':'.review-answers').innerText();
    const service = alt ? content : await page.locator('.review-answers [data-act=editService]').innerText();
    result.recorded={
      desk:content.includes('책상'), washer:content.includes('세탁기'),
      pickup:content.includes('월드컵로 120'), arrival:content.includes('연희로 48'),
      rideDeferred: /트럭 동승 · 미정/.test(content),
      serviceDeferred: /이사 종류 미정|방식 미정|운반 미정|상담 후 결정/.test(service),
      missing:/미정|확인 필요|미입력|나중에 확인/.test(content)
    };
    if(profile==='repair' || profile==='unsure-repair') {
      // The user notices the missing desk in the estimate. Do not open
      // generic details or expand any accordion to find a way to add it.
      if(alt && !/옮길 짐.{0,22}입력/.test(view.text))return stop('견적서의 짐 입력');
      await choose('fixItems',alt?/^입력$/:/짐 추가/);
      await choose('fixDesk',/^책상$/);
      if(!alt) await choose('fixType',/잘 모르겠어요/);
      await choose('fixSave',alt?/^저장$/:/^목록 반영하기$/);
      if(!alt && !van) {
        const check=await inspect('fixCheck');
        if(check.controls.some(c=>/큰 짐은 이게 전부/.test(c.text))) await choose('fixConfirm',/큰 짐은 이게 전부/);
        const loose=await inspect('fixLoose');
        if(loose.controls.some(c=>c.text==='없어요')) {
          await choose('fixNone',/^없어요$/);
          const finish=await inspect('fixCount');
          if(finish.controls.some(c=>c.text==='저장'))await choose('fixFinish',/^저장$/);
        }
      }
      const after=await inspect('repaired');
      await shot('repaired');
      if(!/책상/.test(after.text)|| !/예상 견적서|상세·비교|예상 이사 비용|이사 조건/.test(after.text))
        return stop('보완한 견적서');
      result.status='repaired';
      result.recorded.desk=true;
      result.sameServiceState=alt || (result.recorded.serviceDeferred === /이사 종류 미정|방식 미정|운반 미정|상담 후 결정/.test(
        await page.locator('.review-answers [data-act=editService]').innerText()));
    }
    if(profile==='keep') {
      if(!result.firstView.directSave) {
        result.status='undiscovered';
        if(/임시 저장/.test(view.text)) {
          await revisit();
          result.status='temporary';
        }
        return;
      }
      await choose('save',/^(견적 저장|저장하기|이 기기에 저장)$/);
      const after=await inspect('saved');
      await shot('saved');
      if(!/저장됨|저장함|저장했|저장 완료/.test(after.text)) return stop('저장 완료 확인');
      await revisit();
      result.status='saved';
    }
  };
  try {
    await page.goto(url); await page.evaluate(()=>document.fonts.ready);
    const unknownPlan=['no-plan','unsure-desk','unsure-repair'].includes(profile);
    const none=profile==='unknown'||unknownPlan;
    const desk=['one','omission','known-size','unsure-desk'].includes(profile) || (profile==='prompted' && !alt);
    if(alt) {
      await choose('size',van?/^용달/:unknownPlan?/모르겠어요|미정/:/^포장이사/);
      if(!van) await choose('area',none?/모르겠어요/:/11~20평/);
      // 'rush' knows two addresses and a desk but never opens optional rows.
      if(desk) {
        await choose('options',/옮길 짐/);
        await choose('cargo',/^책상/);
        if(profile==='known-size')await choose('one',/^120cm 이하/);
        await rememberWasher(await inspect('check'));
        await choose('commit',/^저장$/);
      }
      if(profile==='pass') {
        // A deliberate single scroll is the sole exception to the no-scroll model.
        // Cross-browser Home/End do not select or focus any optional control.
        const first=await inspect('options');
        await page.keyboard.press('End');
        const last=await inspect('lastScreen');
        result.passScroll=last.scroll-first.scroll;
        result.lastOptions=last.controls.filter(c=>c.text.includes('입력')).length;
      }
      await choose(desk?'postItem':'options',/^견적서 보기/);
      const optionView=result.frames.find(f=>f.stage==='options');
      result.optionLabels=optionView.controls.filter(c=>/입력/.test(c.text)).map(c=>c.text);
      result.optionOpens=result.actions.filter(a=>a.stage==='options'&&a.label.includes('입력')).length;
    } else {
      await choose('size',van?/^용달/:none?/모르겠어요/:/11~20평/);
      if(profile==='offer') {
        await choose('priceEntry',/비용 비교|예상 비용 먼저 보기/);
        await inspect('firstRates');
        return stop('첫 비용 확인');
      }
      if(!van) {
        await choose('scope',unknownPlan?/^(아직 모르겠어요|나중에 정|상담 후 결정)/:/포장부터|포장이사/);
        await choose('schedule',/아직 미정/);
      }
      if(profile==='prompted'||profile==='origin-only') await street('origin','서울 마포구 월드컵로 120');
      else await choose('origin',/나중에 입력/);
      if(profile==='prompted') await street('destination','서울 서대문구 연희로 48');
      else await choose('destination',/나중에 입력/);
      if(van) await choose('scope',none?/아직 모르겠어요/:/차량만 필요/);
      if(desk) {
        await choose('items',/^짐 추가/);
        await choose('cargo',/^책상$/);
        if(profile==='known-size') {
          await choose('deskType',/기본 책상|일반 책상|120cm/);
          await choose('deskWidth',/120cm/);
        } else await choose('sizeUnknown',/잘 모르겠어요/);
        const selected=await inspect('check');
        const add=selected.controls.some(c=>c.text==='담기');
        if(add) await choose('add',/^담기$/);
        await rememberWasher(add ? await inspect('list') : selected);
      }
      if(van) {
        await choose('cargoEnd',/나중에 정|담기 완료$/);
        await choose('schedule',/아직 미정/);
        await choose('pickup',/아직 미정/);
        await choose('ride',none?/아직 미정/:/따로 이동/);
      } else if(unknownPlan) {
        await choose('cargoEnd',/나중에 정|담기 완료$/);
      } else if(!desk) {
        await choose('cargoEnd',/나중에 정|짐 확인은 나중/);
      } else {
        await choose('cargoEnd',/담기 완료$/);
        const reminder=await inspect('reminder');
        await rememberWasher(reminder);
        if(result.actions.some(a=>a.stage==='return')) await choose('again',/담기 완료$/);
        else await choose('confirm',/큰 짐은 이게 전부/);
        const next = await inspect('postCargo');
        if (next.controls.some(c => /^작업할 짐/.test(c.text))) await choose('work', /^직접 준비/);
        await choose('none',/^없어요$/);
      }
    }
    await receipt();
    // After measuring the untouched first view, use the visible hit area
    // to check a subsequent edit. A locator tap could scroll it into place.
    if (process.env.VERIFY_JOURNEYS === '1' && !alt && !van && ['known-size', 'prompted'].includes(profile)) {
      const view = await inspect('beforeList');
      const item = view.controls.find(button => /^짐 목록.*책상/.test(button.text));
      assert(item, 'desk not visible before opening the list');
      await page.touchscreen.tap(item.x, item.y);
      const panel = page.locator('#quoteTools[open]');
      await panel.waitFor();
      assert.match(await panel.innerText(), /책상/);
      await page.goBack();
      await panel.waitFor({state:'hidden'});
      const after = await inspect('afterList');
      const restored = after.controls.find(button => button.text === item.text);
      assert(restored && Math.abs(restored.y - item.y) <= 1, 'cancel moved the inventory row');
      assert.equal(await page.evaluate(() => document.activeElement.dataset.tool), 'inventory');
    }
  } catch (error) {
    if(!(error instanceof JourneyStop))result.errors.push(String(error).slice(0,180));
  } finally {
    result.horizontalOverflow=result.frames.some(f=>f.clipped);
    await ctx.close();
    writeFileSync(join(SHOTS,id+'.json'),JSON.stringify(result,null,2));
  }
  console.log(id,result.actions.length,result.status,result.blocked||'',result.errors.join(';'),result.network.join(';'));
  return result;
}
// Optional acceptance checks run only after the observational traces are saved.
// Do not convert a missed goal into a retry or give a participant hidden knowledge.
function verifyOutcome(result) {
  if (result.variant === 'D' || !primaryProfiles.includes(result.profile)) return;
  const { id, profile, recorded, firstView } = result;
  assert(!result.horizontalOverflow, id + ' horizontal overflow');
  if (profile === 'price' || profile === 'offer') {
    assert.equal(result.status, 'price', id + ' first price');
    assert(result.priceFacts.basis, id + ' price without a visible basis');
    return;
  }
  const repair = profile === 'repair' || profile === 'unsure-repair';
  assert.equal(result.status, repair ? 'repaired' : profile === 'keep' ? 'saved' : 'review',
    id + ' stopped at ' + result.blocked);
  assert(firstView.directSave, id + ' save not visible on first review');
  assert(firstView.items, id + ' inventory editing is behind the footer');
  if (['unsure-desk','known-size','prompted'].includes(profile)) {
    assert(firstView.desk, id + ' the single item is not visible on the first review');
  }
  if (profile === 'keep') assert(result.reopened, id + ' saved estimate not resumed');
  if (repair) assert(result.sameServiceState, id + ' service changed during inventory edit');
  const hasDesk = repair || ['one','omission','known-size','prompted','unsure-desk'].includes(profile);
  assert.equal(recorded.desk, hasDesk, id + ' desk');
  if (result.van && hasDesk) assert(!result.reminder, id + ' household reminder leaked into van');
  if (profile === 'omission') assert(result.van ? result.recalledFromTile : result.reminder, id + ' visible recall');
  assert.equal(recorded.washer, profile === 'omission', id + ' washing machine');
  assert.equal(recorded.pickup, profile === 'prompted' || profile === 'origin-only', id + ' origin');
  assert.equal(recorded.arrival, profile === 'prompted', id + ' destination');
  const uncertain = ['no-plan','unsure-desk','unsure-repair'].includes(profile) ||
    (result.van && profile === 'unknown');
  assert.equal(recorded.serviceDeferred, uncertain, id + ' unknown service');
  if (result.van && result.variant === 'C') assert.equal(recorded.rideDeferred, uncertain, id + ' ride');
}

(async()=>{
  const browser=await require(PW||'playwright')[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  const results=[];
  try {
    for(const width of (WIDTHS||'320,390').split(',').map(Number))for(const profile of (PROFILES?.split(',') || primaryProfiles)) {
      const cases=await Promise.all(variants.flatMap(variant=>[false,true].map(van=>run(browser,variant,profile,van,width))));
      results.push(...cases);
    }
    const summary=results.map(({frames,actions,...rest})=>({...rest,taps:actions.length}));
    writeFileSync(join(SHOTS,'result.json'),JSON.stringify(summary,null,2));
    assert(results.every(r=>r.errors.length===0&&r.network.length===0), 'Unexpected requests or page errors');
    if (process.env.VERIFY_JOURNEYS === '1') summary.forEach(verifyOutcome);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
