const assert=require('node:assert/strict');
const {PW,WK,CHROME,ORIGIN}=process.env;
(async()=>{
 const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME,ignoreDefaultArgs:['--hide-scrollbars']});
 try {
 for(const [width,height] of [[320,640],[1100,800],[640,360]]) {
 const page=await browser.newPage({viewport:{width,height},isMobile:width===320,hasTouch:width===320,reducedMotion:'reduce'});
 page.setDefaultTimeout(5500);
 await page.goto(ORIGIN);
 for(const sel of ['.truck','[data-act=deferOrigin]','[data-act=pending]','[data-value=vehicle]'])
   await page.locator(sel+':visible').first().click();
 const price=page.locator('.quote-dock .dock-open');
 const next=page.locator('.quote-dock [data-act=cargoDone]');
 async function checkDock() {
   const a=await price.boundingBox(),b=await next.boundingBox();
   assert(a && b && a.x+a.width<=b.x+1 && Math.abs(a.y+a.height/2-b.y-b.height/2)<=2,JSON.stringify([a,b]));
   assert(await next.evaluate(el=>{
     const label=document.createRange();label.selectNodeContents(el);
     return el.scrollWidth<=el.clientWidth+1 && label.getBoundingClientRect().height<=parseFloat(getComputedStyle(el).lineHeight)+1;
   }));
 }
 await checkDock();
 await page.locator('[data-item-icon=책상]').click();
 const choices=page.locator('#choiceSheet');
 const unknown=choices.getByRole('button',{name:'잘 모르겠어요',exact:true});
 await choices.getByRole('button',{name:'규격만 입력',exact:true}).click();
 const sizeBox=await unknown.boundingBox();
 await unknown.click();
 const selected=await unknown.boundingBox();
 assert.equal(sizeBox.height,selected.height);
 assert.equal(await unknown.getAttribute('aria-current'),'true');
 if(process.env.REVIEW && width===320) await page.screenshot({path:process.env.REVIEW+'/unknown.png',scale:'css'});
 await choices.getByRole('button',{name:'담기',exact:true}).click();
 await choices.waitFor({state:'hidden'});
 await checkDock();
 if(process.env.REVIEW && width===320) await page.screenshot({path:process.env.REVIEW+'/dock.png',scale:'css'});
 const opener=page.locator('.cargo-picker .add-item').getByRole('button');
 const appX=()=>page.locator('#app header').evaluate(el=>el.getBoundingClientRect().x);
 const bg=await appX();
 await opener.click();
 const sheet=page.locator('#choiceSheet'),list=sheet.locator('.choice-options'),input=sheet.getByRole('searchbox');
 const box=()=>sheet.evaluate(el=>{const list=el.querySelector('.choice-options'),rect=el.getBoundingClientRect();return [rect.y,rect.height,list.clientWidth,el.querySelector('.choice-heading').getBoundingClientRect().y]});
 const positions=[await box()];
 await input.fill('북타워'); positions.push(await box());
 await input.fill('존재하지않는품목');positions.push(await box());
 await input.fill('');
 await sheet.getByRole('button',{name:'가전',exact:true}).click();positions.push(await box());
 await list.locator('button').first().focus();await page.keyboard.press('End');
 const last=list.locator('button').last(),label=await last.innerText();
 const before=await list.evaluate(el=>el.scrollTop);
 await last.click();positions.push(await box());
 await sheet.locator('[data-choice-back]').click();
 const returned=await list.evaluate(el=>({scroll:el.scrollTop,focus:document.activeElement.textContent}));
 console.log(width,JSON.stringify(positions),'back',before,returned.scroll);
 {
   for(const p of positions) for(const idx of [0,1,2,3]) assert(Math.abs(p[idx]-positions[0][idx])<=1,JSON.stringify(positions));
   assert(Math.abs(returned.scroll-before)<=1);assert.equal(returned.focus,label);assert(Math.abs(await appX()-bg)<=1);
   await page.goBack();await sheet.getByRole('button',{name:'가전',exact:true}).waitFor();
   await input.fill('드럼 16kg');await list.getByRole('button',{name:/드럼.*16kg/}).first().click();
   for(const target of [sheet.locator('h2'),sheet.getByRole('button',{name:'담기',exact:true})]) {
     const rect=await target.boundingBox(); assert(rect && rect.y>=0 && rect.y+rect.height<=height+1);
   }
   await sheet.locator('[data-choice-back]').click();assert.equal(await input.inputValue(),'드럼 16kg');
 }
 await sheet.getByRole('button',{name:'닫기',exact:true}).click();await sheet.waitFor({state:'hidden'});
 assert(Math.abs(await appX()-bg)<=1);await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
