const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {join} = require('node:path');
const { ORIGIN, PW, WK, CHROME, SIZES, SHOTS } = process.env;
const {openCargo, finishCargo}=require('../add-cargo.cjs');

async function visit(browser, viewport, prefix, task) {
  assert(['127.0.0.1','localhost'].includes(new URL(ORIGIN).hostname));
  const context=await browser.newContext({viewport,hasTouch:true,isMobile:viewport.width<760,timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  let page=await context.newPage();
  const name=prefix+'-'+viewport.width+'x'+viewport.height, errors=[];
  page.setDefaultTimeout(5200);
  const noteError = error=>errors.push(error.message);
  page.on('pageerror', noteError);
  await context.route('**/*',route=>{
    const endpoint=new URL(route.request().url());
    if(endpoint.origin!==ORIGIN)return route.abort();
    if(endpoint.pathname.startsWith('/api/')&&endpoint.pathname!=='/api/preview'){
      errors.push(endpoint.pathname);
      return route.abort();
    }
    return route.continue();
  });
  async function reopen() {
    await page.close();
    page=await context.newPage();
    page.on('pageerror',noteError);
    page.setDefaultTimeout(5200);
    await page.goto(ORIGIN);
    return page;
  }
  const at=(selector)=>page.locator(selector+':visible').first();
  const tap=selector=>at(selector).tap();
  const act=key=>tap('[data-act="'+key+'"]');
  const press=name=>page.getByRole('button',{name,exact:true}).tap();
  const shot=async stage=>{
    if(!SHOTS)return;
    mkdirSync(SHOTS,{recursive:true});
    await page.waitForTimeout(250);
    await page.screenshot({path:join(SHOTS,name+'-'+stage+'.png'),scale:'css'});
  };
  async function packing(){
    await tap('[data-value="11~20평"]');
    await tap('[data-value=포장이사]');
    await act('deferDate');
    await act('deferOrigin');
    await act('pending');
  }
  async function position(selector) {
    return (await at(selector).boundingBox()).y;
  }
  try{
    await page.goto(ORIGIN);
    await task({ page, reopen, viewport, shot, at, tap, act, press, packing, position, openCargo:()=>openCargo(page), finishCargo:()=>finishCargo(page) });
    assert.deepEqual(errors,[]);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    console.log('PASS',name);
  }catch(error){
    await shot('error');
    throw error;
  }finally{await context.close()}
}

async function exercise(prefix, task){
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {
    for (const value of (SIZES || '320x480,390x800,1280x900').split(',')){
      const [width,height]=value.split('x').map(Number);
      await visit(browser,{width,height},prefix,task);
    }
  } finally{await browser.close()}
}

module.exports={exercise};
