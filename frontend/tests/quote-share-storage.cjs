const assert = require('node:assert/strict');
const {chooseDate} = require('./calendar-field.cjs');
const {PW, WK, CHROME, DEV_ORIGIN, SHOTS} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    for (const [i,size] of ['11~20평','용달(작은 짐)'].entries()) {
      const p = await browser.newPage({viewport:{width:i?320:390,height:750},isMobile:true,hasTouch:true});
      p.setDefaultTimeout(6000);
      const errors=[]; p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>{
        Object.defineProperty(navigator,'canShare',{value:({files})=>files?.length===1 && files[0].type==='application/pdf'});
        Object.defineProperty(navigator,'share',{value:async ({files})=>{
          window.sharedFile={name:files[0].name, signature:await files[0].slice(0,5).text()};
          throw new DOMException('cancelled','AbortError');
        }});
      });
      await p.goto(DEV_ORIGIN);
      await p.locator('header [data-act=call]').click();
      const dialog=p.locator('dialog[open]');
      await dialog.locator('[data-person=name]').fill('가상 고객');
      await dialog.locator('[data-act=accountContact]').click();
      await dialog.locator('.account-sign-in').waitFor();
      assert.equal(await dialog.getByText('로그인 없이 계속').count(),0);
      if (SHOTS && !i) await dialog.screenshot({path:SHOTS+'/login.png'});
      await dialog.locator('.sheet-close').click();
      assert.equal(await dialog.locator('[data-person=name]').inputValue(),'가상 고객');
      await dialog.locator('.sheet-close').click();
      await dialog.waitFor({state:'hidden'});
      await p.evaluate(async size=>{
        const {d}=await import('/src/features/estimate/model/draft.js');
        const {stage}=await import('/src/features/navigation/model/stages.ts');
        const {questionFlow}=await import('/src/features/navigation/model/question-flow.js');
        const {draw}=await import('/src/app/render.tsx');
        Object.assign(d,{size,type:size.startsWith('용달')?'일반이사':'포장이사',date:'2030-02-03',staff:'필요해요',
          a0:'출발 건물',a1:'도착 건물',f0:'2',f1:'4',way0:'계단',way1:'엘리베이터',helpers0:'1명',helpers1:'1명'});
        questionFlow.step=stage.review; draw();
      },size);
      const act=name=>p.locator('[data-act='+name+']:visible').first().click();
      const review=p.locator('.review-answers');
      assert.equal(await review.locator('[data-tool=exportQuote]').count(),0);
      const editor=p.locator('dialog[data-estimate-sheet][open]');
      await act('storagePlan'); await editor.locator('[data-field=pickupDate]').waitFor();
      await editor.locator('.sheet-close').click();
      await editor.waitFor({state:'hidden'});
      assert.match(await review.locator('[data-act=storagePlan]').innerText(),/선택 안 함/);
      await act('storagePlan');
      await chooseDate(p,editor.locator('[data-field=pickupDate]'),'2030-02-07');
      await editor.getByRole('button',{name:'일정 저장'}).click();
      await editor.waitFor({state:'hidden'});
      assert.match(await review.locator('[data-act=storagePlan]').innerText(),/2030년 2월 7일/);
      assert.doesNotMatch(await review.locator('[data-act=storagePlan]').innerText(),/선택 안 함/);
      await act('storagePlan'); await editor.getByRole('button',{name:'당일 이사',exact:true}).click();
      await editor.getByRole('button',{name:'일정 저장'}).click();
      await editor.waitFor({state:'hidden'});
      await review.locator('[data-act=storagePlan]').waitFor();
      assert.match(await review.locator('[data-act=storagePlan]').innerText(),/선택 안 함/);
      await p.locator('main [data-tool=quote]').first().click();
      await p.locator('#quoteTools [data-tool=exportQuote]').click();
      const panel=p.locator('#quoteTools');
      const share=panel.getByRole('button',{name:'PDF 공유하기',exact:true});
      await share.waitFor();
      if (SHOTS && !i) await panel.screenshot({path:SHOTS+'/share.png'});
      await share.click();
      await p.waitForFunction(()=>window.sharedFile?.signature==='%PDF-');
      assert.equal(await panel.locator('[role=alert]:not(:empty)').count(),0);
      await panel.locator('.export-price-option input').check();
      await share.click();
      await p.waitForFunction(()=>window.sharedFile?.name==='이사 견적 요약.pdf');
      assert.deepEqual(errors,[]);
      console.log('PASS',size,'login close, storage add/cancel/save/remove, share File and cancel');
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
