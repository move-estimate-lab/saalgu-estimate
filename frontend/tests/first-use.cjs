// Mobile first pass. No expanding menus, scrolling to offscreen answers or retrying a wrong choice.
// Synthetic data, isolated demo only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const pw = require(process.env.PW || 'playwright');
const { ORIGIN, STAFF_KEY, CHROME, WK, SHOTS } = process.env;
assert(ORIGIN && STAFF_KEY);
(async () => {
  const browser = await (WK ? pw.webkit : pw.chromium).launch({executablePath:WK || CHROME});
  try {
    for (const van of [false,true]) {
      const page = await browser.newPage({viewport:van ? {width:320,height:640} : {width:360,height:740},
        isMobile:true,hasTouch:true,locale:'ko-KR',reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      let n=0;
      const shot = async () => {
        await page.waitForTimeout(340);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
        if (SHOTS) await page.screenshot({path:SHOTS+'/'+(van?'van':'pack')+String(++n).padStart(2,'0')+'.png'});
      };
      const tap = async (start, input) => {
        await shot();
        const choices = await page.evaluate(()=>Array.from(document.querySelectorAll('button,input,summary,label')).flatMap(el=>{
          const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          if (!el.contains(document.elementFromPoint(x,y)) || el.disabled) return [];
          const text=(el.innerText || el.placeholder || el.getAttribute('aria-label') || '').trim().replace(/\s+/g,' ');
          return [{text,x,y}];
        }).sort((a,b)=>a.y-b.y));
        const target=choices.find(c=>input && c.text===start) || choices.find(c=>c.text.startsWith(start));
        assert(target,JSON.stringify({start,choices}));
        await page.touchscreen.tap(target.x,target.y);
        if(input) await page.keyboard.insertText(input);
      };
      await page.goto(ORIGIN);
      if(van){
        await tap('용달');
        await tap('건물명','강서구');await tap('동네만 입력');
        await tap('건물명','양천구');await tap('동네만 입력');
        await tap('집 안까지 맡길게요');
        await tap('층수','3');await tap('운반 방법 선택하기');await tap('계단');
        await tap('층수는 아직 미정');await tap('상담 후 결정');
        await tap('세탁기');await tap('잘 모르겠어요 · 바로 담기');await tap('+');assert.equal(await page.locator('.cargo-picker .item-count').inputValue(),'2');
        await tap('−');await tap('날짜 선택하기');await tap('아직 미정이에요');
      }else{
        await tap('11~20평');await tap('포장부터');await tap('아직 미정이에요');
        await tap('건물명','마포구청');await tap('마포구청');await tap('다음');await tap('층수','3');await tap('운반 방법 선택하기');await tap('계단');
        await tap('건물명','강남구청');await tap('강남구청');await tap('다음');await tap('층수','1');await tap('운반 방법 선택하기');await tap('계단 없이');
      }
      await page.locator('#reviewPrice').waitFor();
      assert.equal(await page.locator('.contact-sheet').count(),0);
      await tap('이 조건으로 상담받기');
      await shot();
      await page.locator('[data-person=name]').fill('가상 고객');
      await page.locator('[data-person=name]').press('Enter');
      assert(await page.locator('[data-person=phone]').evaluate(el=>el===document.activeElement));
      await page.keyboard.insertText('01000000000');
      await tap('필수 항목');
      await tap('상담 신청하기');
      const id=await page.locator('.receipt-id span').innerText();
      await shot();
      await page.goto(ORIGIN+'/?staff#'+fs.readFileSync(STAFF_KEY,'utf8').trim());
      await page.locator('.staff-row').filter({hasText:id}).tap();
      const brief=await page.locator('.staff-brief').innerText();
      assert.match(await page.locator('.estimate-assumptions').innerText(),van?/10km 이내/:/지역 대표/);
      if(SHOTS)await page.screenshot({path:SHOTS+'/'+(van?'staff-van':'staff-pack')+'.png',fullPage:true});
      assert.match(brief,van?/세탁기 1개/:/학동로 426/);
      assert.match(brief,/계단/);
      assert.deepEqual(errors,[]);
      console.log(van?'van':'pack','PASS');
      await page.close();
    }
  } finally {await browser.close()}
})();
