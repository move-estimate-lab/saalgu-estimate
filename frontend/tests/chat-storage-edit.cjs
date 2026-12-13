// The two dates share one editor. The action that opened it owns the initial focus.
const assert = require('node:assert/strict');
const {tapCurrentQuestion} = require('./support/tap-current-question.cjs');
const {mkdirSync} = require('node:fs');
const {chooseDate} = require('./calendar-field.cjs');
const {PW, WK, CHROME, ORIGIN, SHOTS} = process.env;
assert(['localhost','127.0.0.1'].includes(new URL(ORIGIN).hostname));

async function editDates(browser, van, width, height) {
  const p = await browser.newPage({viewport:{width,height}, hasTouch:true, isMobile:width < 760, locale:'ko-KR'});
  const id = 'storage-'+(van?'van':'pack')+'-'+width+'x'+height;
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/preview') {
      errors.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const tap = selector => p.locator(selector+':visible').first().tap();
  const act = action => tap('[data-act='+action+']');
  const answer = name => p.locator('[data-chat-reply='+name+']');
  const shot = async label => {
    if (!SHOTS) return;
    await p.waitForTimeout(250);
    await p.screenshot({path:SHOTS+'/'+id+'-'+label+'.png',scale:'css'});
  };
  const focused = async selector => {
    await p.waitForFunction(s => document.activeElement.matches(s), selector);
    await p.waitForFunction(() => {
      const el = document.activeElement;
      const rect = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.x+rect.width/2, rect.y+rect.height/2));
    });
  };
  // Use the calendar's Korean date, including at a month or year boundary.
  const date = days => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'})
    .format(new Date(Date.now()+days*86400000));
  const draft = van ? '오전 열 시쯤' : '서울 서대문구';
  const current = van ? '#pickupTime' : '#chatStreet';
  const verifyReturn = async () => {
    await p.waitForFunction(selector => document.activeElement.matches(selector+', [data-chat-edit]'), current);
    if (await p.locator('[data-chat-edit]:focus').count()) {
      assert.equal(await p.locator(current).inputValue(),draft);
      await tapCurrentQuestion(p);
    }
    await focused(current);
    assert.equal(await p.locator(current).inputValue(),draft);
  };
  const panel = p.locator('dialog[data-estimate-sheet][open]');
  const pickup = 'dialog[data-estimate-sheet][open] [data-field=pickupDate]';
  const cancel = async () => {
    await panel.locator('.sheet-close').tap();
    await panel.waitFor({state:'hidden'});
  };
  const review = p.locator('.review-answers');
  try {
    await p.goto(ORIGIN+'/');
    if (van) {
      await tap('.truck');await act('deferOrigin');await act('pending');
      await tap('[data-act=vanOption][data-value=vehicle]');await act('cargoDone');
    } else {
      await tap('[data-value="11~20평"]');await tap('[data-value=포장이사]');
    }
    await act('addStorage');
    await tap('main #dateValue');
    await p.locator('#quoteTools[open] .schedule-options').waitFor();
    assert.deepEqual(await p.locator('#quoteTools .schedule-options button').allTextContents(), ['날짜 선택', '대략적인 시기']);
    await p.goBack();
    await p.locator('#quoteTools[open]').waitFor({state:'hidden'});
    assert(await p.getByRole('button',{name:'아직 미정이에요',exact:true}).isVisible());
    await act('storeToday');
    await chooseDate(p,p.locator('main [data-field=pickupDate]'),date(3));
    await p.locator('#pickupTime').waitFor();
    await shot('departure');
    const arrival = '오후 3시 이후';
    if (!van) {
      await p.locator('#pickupTime').fill('오전 9시');
      await act('sendTripText');
      await p.locator('#deliveryTime').fill(arrival);
      await shot('arrival');
      await act('sendTripText');
    }
    await p.locator(current).fill(draft);
    const startText = await answer('storeDate').innerText();
    const endText = await answer('pickupDate').innerText();
    await answer('timing').getByRole('button').tap();
    await focused('dialog[data-estimate-sheet][open] [aria-pressed=true]');
    await cancel(); await verifyReturn();
    await answer('storeDate').getByRole('button').tap();
    await focused('dialog[data-estimate-sheet][open] [data-value=moveDate]');
    await p.goBack(); await verifyReturn();
    await answer('pickupDate').getByRole('button').tap();
    await focused(pickup);
    await chooseDate(p,p.locator(pickup),date(2));
    await cancel(); await verifyReturn();
    assert.equal(await answer('pickupDate').innerText(),endText);
    await answer('pickupDate').getByRole('button').tap();
    await focused(pickup);
    await chooseDate(p,p.locator(pickup),date(1));
    await p.getByRole('button',{name:'일정 저장'}).tap();
    await verifyReturn();
    assert.equal(await answer('storeDate').innerText(),startText);
    assert.notEqual(await answer('pickupDate').innerText(),endText);
    await shot('return');
    if (van) {
      await act('sendTripText');
      await p.locator('#deliveryTime').fill(arrival);
      await shot('arrival');
      await act('sendTripText');
      await tap('[data-act=answerRide][data-value=no]');
    } else {
      await p.locator(current).fill('');
      await act('deferOrigin');await act('pending');await act('finishPackingInventory');
    }
    const start = review.locator('[data-act=revisedate]');
    const end = review.locator('[data-act=storagePlan]');
    await end.waitFor();
    assert.match(await end.innerText(),/보관 1박/);
    const before = await review.innerText();
    // A checklist above the route may mention '출발지 주소'. Assert the order
    // of the actual controls, regardless of the remaining tasks.
    const order = await review.locator('[data-act=revisedate], [data-act=storagePlan], .review-route')
      .evaluateAll(nodes => nodes.map(node=>node.dataset.act || 'route'));
    assert.deepEqual(order,['revisedate','storagePlan','route']);
    assert((await start.innerText()).includes(van ? draft : '오전 9시'));
    assert(!(await start.innerText()).includes(arrival));
    assert((await end.innerText()).includes(arrival));
    assert(!(await end.innerText()).includes(van ? draft : '오전 9시'));
    await shot('review');
    await end.tap(); await focused(pickup);
    assert.equal(await p.locator(pickup).getAttribute('value'),date(1));
    const arrivalTime = panel.getByRole('textbox', { name: '도착 희망 시간' });
    const departureTime = panel.getByRole('textbox', { name: '출발 희망 시간' });
    assert.equal(await arrivalTime.inputValue(),arrival);
    assert.equal(await departureTime.inputValue(),van ? draft : '오전 9시');
    await shot('edit');
    const geometry = () => panel.evaluate(dialog =>
      ['.panel-head', '[aria-label="짐 보관"]', '.panel-footer'].map(sel => Math.round(dialog.querySelector(sel).getBoundingClientRect().top)));
    // These controls belong to different stops. A visible price must never
    // obscure the second arrival field or the ride choice on a short phone.
    assert(await panel.getByRole('group', {name:'맡기는 날'}).getByRole('textbox',{name:'출발 희망 시간'}).isVisible());
    assert(await panel.getByRole('group', {name:'받는 날'}).getByRole('textbox',{name:'도착 희망 시간'}).isVisible());
    const clipped = await panel.locator('button,input').evaluateAll(nodes => nodes.filter(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      return !el.contains(document.elementFromPoint(r.left+r.width/2, r.bottom-2));
    }).map(el => el.getAttribute('aria-label') || el.innerText || el.placeholder));
    assert.deepEqual(clipped, []);
    const ride = panel.getByRole('group', { name: '트럭 동승', exact: true });
    const checkRide = async () => {
      const buttons = await ride.getByRole('radio').evaluateAll(radios =>
        radios.map(radio => {
          const { top, width, height } = radio.labels[0].getBoundingClientRect();
          return { top, width, height, value: radio.value };
        }));
      assert.deepEqual(buttons.map(b => b.value), van ? ['yes', 'no', 'later'] : []);
      for (const b of buttons) {
        assert(b.width >= 44 && b.height >= 44, 'small ride touch target: ' + b.value);
        for (const key of ['top', 'width', 'height'])
          assert(Math.abs(b[key] - buttons[0][key]) <= 1, 'ride choices differ in ' + key);
      }
      return buttons;
    };
    const originalRide = await checkRide();
    const original = await geometry();
    await panel.getByRole('button', {name:'당일 이사', exact:true}).tap();
    assert.deepEqual(await geometry(),original,'switch to same day moves the schedule panel');
    assert.equal(await arrivalTime.count(),0);
    if (van) {
      const sameDayRide = await checkRide();
      assert(Math.abs(sameDayRide[0].top - originalRide[0].top) <= 1, 'tab change moved ride options');
      await ride.getByRole('radio', {name:/동승을 희망/}).tap();
    }
    await panel.getByRole('button', {name:'보관 후 받기', exact:true}).tap();
    assert.deepEqual(await geometry(),original,'switch back to storage moves the schedule panel');
    assert.equal(await arrivalTime.inputValue(),arrival);
    assert.equal(await departureTime.inputValue(),van ? draft : '오전 9시');
    if (van) {
      assert(await ride.getByRole('radio', {name:/동승을 희망/}).isChecked());
      await ride.getByRole('radio', {name:/아직 미정/}).tap();
    }
    await arrivalTime.fill('취소할 시간');
    await p.goBack(); await panel.waitFor({state:'hidden'}); await end.waitFor();
    assert.equal(await review.innerText(),before);
    await start.tap(); await focused('dialog[data-estimate-sheet][open] [data-value=moveDate]');
    if (van) assert(await ride.getByRole('radio', {name:/따로 이동/}).isChecked());
    if (!van) {
      // A long description is a single choice, even inside the smaller
      // storage row. Reopening it should offer the entire text for editing.
      const rough = '다음 달 중 관리사무소에서 가능한 날짜를 확인한 뒤 결정할게요';
      const tools = p.locator('#quoteTools[open]');
      const input = tools.locator('#periodInput');
      await panel.getByRole('button',{name:'당일 이사',exact:true}).tap();
      await panel.getByRole('button',{name:'대략적인 시기',exact:true}).tap();
      await input.fill(rough);
      await tools.getByRole('button',{name:'희망 시기 저장'}).tap();
      await tools.waitFor({state:'hidden'});
      assert.deepEqual(await geometry(), original, 'rough period moved the same-day tab');
      await panel.getByRole('button',{name:'보관 후 받기',exact:true}).tap();
      assert.deepEqual(await geometry(), original, 'rough period moved the storage tab');
      await panel.locator('[data-value=moveDate]').tap();
      assert.equal(await input.inputValue(), rough);
      await tools.getByRole('button',{name:'날짜 선택',exact:true}).tap();
      await tools.locator('.calendar').waitFor();
      await p.goBack();
      await tools.waitFor({state:'hidden'});
      assert.equal(await arrivalTime.inputValue(), arrival);
    }
    await cancel(); await start.waitFor();
    assert.equal(await review.innerText(),before);
    await end.tap();
    await arrivalTime.fill('저녁 7시');
    await panel.getByRole('button',{name:'일정 저장'}).tap();
    await panel.waitFor({state:'hidden'});
    await end.waitFor();
    await p.reload();
    assert((await start.innerText()).includes(van ? draft : '오전 9시'));
    assert((await end.innerText()).includes('저녁 7시'));
    assert(!(await end.innerText()).includes(arrival));
    assert.deepEqual(errors,[]);
    console.log(id, '날짜별 포커스, 취소·뒤로·저장과 작성 중 입력, 견적 복귀 확인');
  } catch (e) {
    await shot('failure');
    console.error(id,(await p.locator('body').innerText()).slice(-300),errors);
    throw e;
  } finally {await p.close();}
}

(async()=>{
  if (SHOTS) mkdirSync(SHOTS,{recursive:true});
  const b=await require(PW||'playwright')[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    for (const [width,height] of [[320,416],[320,480],[320,568],[390,800],[667,375],[1280,900]])
      await Promise.all([true,false].map(van=>editDates(b,van,width,height)));
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
