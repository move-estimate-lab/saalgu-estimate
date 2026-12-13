// A customer who loses connectivity must be able to recover or withdraw a
// temporary handoff. The only successful writes here are disposable tickets.
const {PW,WK,CHROME,ORIGIN,SHOTS} = process.env;
const {mkdirSync} = require('node:fs');
const assert = require('node:assert/strict');
const {staffLogin} = require('./dial-handoff.cjs');
assert(['127.0.0.1','localhost'].includes(new URL(ORIGIN).hostname));
async function run(browser) {
  const ctx=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
  const agent=await browser.newPage({viewport:{width:1080,height:760}});
  const errors=[];
  let issue=0, revoke=0, page;
  const identity = [];
  const network = async route => {
    const req=route.request(), url=new URL(req.url());
    if(url.origin!==ORIGIN) return route.abort();
    if(!url.pathname.startsWith('/api/'))return route.continue();
    if(url.pathname==='/api/dial-issue'){
      ++issue;
      const {conditions,owner}=req.postDataJSON();
      identity.push(owner);
      assert.equal(conditions.rideRequested,false);
      assert.equal(conditions.inventoryDeferred,true);
      assert.equal(conditions.dateDeferred,true);
      if(issue===1) return route.abort('internetdisconnected');
      if(issue===2) {
        const remote=await route.fetch();
        assert.equal(remote.status(),200);
        return route.abort('connectionclosed');
      }
    }
    if(url.pathname==='/api/dial-revoke' && ++revoke===1) return route.abort('internetdisconnected');
    if(!/^\/api\/(preview|staff|dial-(issue|current|revoke|read|active))$/.test(url.pathname)){
      errors.push(url.pathname); return route.abort();
    }
    return route.continue();
  };
  await ctx.route('**/*',network);
  await agent.route('**/*',network);
  const open=async()=>{
    page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(ORIGIN);
  };
  const tap = name => page.locator('[data-act="'+name+'"]:visible').first().tap();
  const shot=async name=>{
    if(!SHOTS)return;
    mkdirSync(SHOTS,{recursive:true});
    await page.screenshot({path:SHOTS+'/'+name+'.png',scale:'css',mask:[page.locator('.ticket strong')]});
  };
  const contact = () => page.locator('dialog[open]');
  try {
    await open();
    await page.locator('.truck').tap(); await tap('deferOrigin'); await tap('pending');
    await page.locator('[data-value=vehicle][data-act=vanOption]').tap();
    await tap('cargoDone'); await tap('continueTrip'); await tap('skipTripText');
    await page.locator('[data-act=answerRide][data-value=no]').tap();
    await page.locator('.review-answers').waitFor();
    await tap('quickDial');
    await page.locator('#shareDial').check();
    const share=contact().locator('[data-act=shareDial]');
    await tap('shareDial');
    await contact().getByText(/발급 여부/).waitFor();
    await shot('retry');
    const declines=contact().locator('[data-act=simulateDial]');
    const retries=[await share.boundingBox(),await declines.boundingBox()];
    assert(Math.abs(retries[0].y-retries[1].y)<1, 'footer moved on retry');
    assert(await share.isEnabled());
    await tap('shareDial');
    const code=page.locator('.ticket strong');
    await code.waitFor();
    assert.equal(issue,2);
    assert(identity[0]===identity[1]);
    assert.equal(await contact().getByText(/발급 여부/).count(),0);
    const value=(await code.innerText()).replace(/\s/g,'');
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('saalgu.dial.')).length),0);
    await page.close();await open();
    await page.getByRole('button',{name:'상담번호 확인·폐기'}).first().tap();
    assert((await page.locator('.ticket strong').innerText()).replace(/\s/g,'')===value);
    agent.setDefaultTimeout(6500);
    await staffLogin(agent);
    await agent.locator('#code').fill(value); await agent.locator('#lookupTicket [type=submit]').click();
    await agent.getByText('고객이 전달한 내용').waitFor();
    const text=await agent.locator('#deskResult').innerText();
    assert(text.includes('따로 이동') && text.includes('날짜 미정'));
    const deferred = agent.locator('#deskResult .follow-up').filter({hasText:'미정으로 남은 항목'});
    assert.match(await deferred.innerText(), /짐의 종류와 양/);
    assert.doesNotMatch(text, /포장 범위/);
    await tap('revoke');
    await contact().getByText(/폐기 여부/).waitFor();
    await shot('revoke-retry');
    assert(await page.locator('.ticket').isVisible());
    await tap('revoke');await page.locator('.ticket').waitFor({state:'hidden'});
    await agent.getByText(/번호가 맞는지/).waitFor();
    assert.equal(issue,2);assert.equal(revoke,2);
    assert.deepEqual(errors,[]);
    console.log('용달 날짜 미정·따로 이동 전달, 연결 실패, 응답 유실, 새 탭에서 회수 및 폐기 재시도 통과');
  } finally {
    if(page && !page.isClosed() && await page.locator('[data-act=revoke]:visible').count()) {
      await page.unrouteAll({behavior:'wait'});
      await ctx.unrouteAll({behavior:'wait'});
      await tap('revoke'); await page.locator('.ticket').waitFor({state:'hidden'});
    }
    await ctx.close();await agent.close();
  }
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
