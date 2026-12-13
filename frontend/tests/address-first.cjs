const {continueCarryDetails} = require('./carry-steps.cjs');
const assert=require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN}=process.env;
(async()=>{
 const b=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
 try{
  for(const width of [320,390]){
   const p=await b.newPage({viewport:{width,height:width===320?640:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   p.setDefaultTimeout(4500);
   const tap=s=>p.locator(s+':visible').first().tap();
   await p.goto(ORIGIN);
   for(const q of ['[data-value="11~20평"]','[data-value=포장이사]','[data-act=deferDate]'])await tap(q);
   const area=async a=>{await tap('[data-act=manualAddress]');await p.locator('#manual').fill(a); await tap('[data-act=useManual]')};
   await area('서울 역삼동');
   const unit=p.locator('.unit-entry input'),floor=p.locator('#floorValue');
   assert(await unit.isVisible());assert(!await floor.isVisible());
   assert.equal(await unit.getAttribute('placeholder'),'예) 101동 502호');
   const floorEdit = p.locator('.unit-entry [data-act=enterFloor]');
   assert(await floorEdit.isHidden());
   await p.getByRole('button',{name:'다음',exact:true}).tap();
   await floor.waitFor();await p.goBack();await unit.waitFor();
   await unit.fill('502호');assert(!await floor.isVisible());
   const next=p.getByRole('button',{name:'다음',exact:true});assert(await floorEdit.isHidden());
   await unit.fill('');assert(await floorEdit.isHidden());
   await unit.fill('502호');await next.tap();
   assert.equal(await unit.count(),0);
   await p.goBack();await unit.waitFor();
   assert.equal(await unit.inputValue(),'502호');
   await next.tap();await floor.fill('4');await tap('[data-act=showCarry]');await tap('[data-act=stairsOnly]');
await continueCarryDetails(p);
   await area('서울 잠실동');assert(!await floor.isVisible());await unit.fill('별관');assert(await floorEdit.isHidden());
   assert.equal(await p.locator('main [data-act=pending]').count(),0);
   await tap('header [data-act=back]');
   const destination = p.getByRole('heading',{name:'어디로 이사하세요?'});
   await destination.waitFor();
   assert(await p.getByRole('button',{name:'나중에 입력',exact:true}).isVisible());
   await tap('[data-act=keepAddress]');
   assert.equal(await unit.inputValue(),'별관');
   await tap('.last-answer[data-answer=search]');
   await destination.waitFor();
   await area('서울 성수동');assert.equal(await unit.inputValue(),'');
   await unit.fill('별관');
   await tap('[data-act=showCarry]');assert(await floor.isVisible());
   assert.equal(await unit.count(),0);
   await p.reload();await floor.waitFor();
   await tap('header [data-act=back]');await unit.waitFor();
   assert.equal(await unit.inputValue(),'별관');
   await tap('[data-act=showCarry]');
   await floor.fill('3');await tap('[data-act=showCarry]');await tap('[data-act=liftRide]');
await continueCarryDetails(p);
   assert.match(await p.locator('.review-route .stop').first().innerText(),/4층[\s\S]*계단/);
   assert.match(await p.locator('.review-route .stop').last().innerText(),/3층[\s\S]*엘리베이터/);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
