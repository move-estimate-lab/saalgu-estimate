const assert = require('node:assert/strict');
const {PW, WK, CHROME, ORIGIN, SHOTS} = process.env;
(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({executablePath:WK || CHROME});
  try {
    for (const width of [320,390]) {
      const page = await browser.newPage({viewport:{width,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(ORIGIN);
      for (const selector of ['.truck','[data-act=deferOrigin]','[data-act=pending]','[data-value=vehicle]'])
        await page.locator(selector + ':visible').first().tap();
      const sheet = page.locator('#choiceSheet');
      const answer = name => sheet.getByRole('button',{name,exact:true}).tap();
      const body = page.locator('.cargo-picker');
      const panel = page.locator('#quoteTools');
      const tileStyle = root => root.locator('[data-item-icon=냉장고]').evaluate(el => {
        const {borderRadius, fontSize, fontWeight, color, display} = getComputedStyle(el);
        return {borderRadius, fontSize, fontWeight, color, display};
      });
      for (const root of [body,panel]) {
        if (root === panel) {
          const selectedTile = await tileStyle(body);
          await page.locator('#app [data-tool=more]:visible').first().tap();
          await panel.locator('[data-tool=inventory]').tap();
          assert.deepEqual(await tileStyle(panel), selectedTile);
        }
        const rows = root.locator('.item-row');
        const existing = await rows.count();
        await root.locator('[data-item-icon=냉장고]').tap();
        await answer('단문냉동고');
        assert.equal(await sheet.locator('h2').innerText(),'냉장고 종류');
        assert.equal(await sheet.locator('.choice-step').isVisible(),false);
        await sheet.getByRole('spinbutton').fill('2');
        await answer('담기');
        await sheet.waitFor({state:'hidden'});
        const freezer = rows.filter({has:page.getByRole('button',{name:/냉장고 종류와 규격, 단문냉동고/})});
        assert.equal(await freezer.locator('input').inputValue(), root === body ? '2' : '5');
        await freezer.locator('[data-tool=plus]').tap();
        await root.locator('[data-item-icon=냉장고]').tap();
        await answer('양문형냉장고');
        assert.match(await sheet.locator('h2').innerText(),/규격/);
        await answer('4도어');
        await answer('담기');
        await sheet.waitFor({state:'hidden'});
        assert.equal(await rows.count(), Math.max(2, existing));
        if (SHOTS && width === 390) {
          await root.locator('[data-item-icon=냉장고]').scrollIntoViewIfNeeded();
          await page.screenshot({path:SHOTS+'/'+(root === body ? 'question-items' : 'panel-items')+'.png',scale:'css'});
        }
        await root.locator('.add-item').getByRole('button').tap();
        await sheet.getByRole('searchbox').fill('가습기');
        await answer('가습기');
        await sheet.waitFor({state:'hidden'});
        assert.equal(await root.getByRole('button',{name:'전체 짐 찾기'}).count(),0);
        assert.equal(await root.locator('.add-item').getByRole('button').count(),1);
        await root.locator('.add-item').getByRole('button').tap();
        await sheet.getByRole('searchbox').fill('북타워');
        await answer('북타워');
        await sheet.waitFor({state:'hidden'});
        const tower = rows.filter({hasText:'북타워'});
        const before = Number(await tower.locator('.item-count').inputValue());
        await tower.locator('[data-tool=plus]').tap();
        assert.equal(Number(await tower.locator('.item-count').inputValue()), before + 1);
        const custom = root === body ? '수제 캣워크' : '접이식 촬영대';
        await root.locator('.add-item').getByRole('button').tap();
        await sheet.getByRole('searchbox').fill(custom);
        await answer('‘' + custom + '’ 담기');
        await sheet.waitFor({state:'hidden'});
        const names = await root.locator('[data-item-description]').evaluateAll(inputs => inputs.map(input => input.value));
        assert(names.includes(custom));
        if (root === panel) assert(names.includes('수제 캣워크'));
        if (!await root.locator('.photo-access').evaluate(el => el.open)) await root.locator('.photo-access summary').first().tap();
        assert(await root.locator('[data-photo-input]').isVisible());
        if (root === body) {
          // Substitute deterministic recognition; the actual file control and rendering are exercised.
          const image=await page.evaluate(()=>{
            window.tf={ready:async()=>{}};
            window.cocoSsd={load:async()=>({detect:async()=>[{class:'tv'}]})};
            return document.createElement('canvas').toDataURL('image/png').split(',')[1];
          });
          await root.locator('[data-photo-input]').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
          await root.getByText('사진에서 찾음').waitFor();
          assert.equal(await panel.isVisible(),false);
          if (SHOTS) await page.screenshot({path:SHOTS+'/inline-'+width+'.png',fullPage:true});
        } else {
          await panel.locator('[data-tool=close]').tap();
          await panel.waitFor({state:'hidden'});
          assert.equal(await body.locator('.item-row').filter({has:page.getByRole('button',{name:/냉장고 종류와 규격, 단문냉동고/})}).locator('input').inputValue(),'3');
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      await page.locator('#app [data-tool=more]:visible').first().tap();
      await panel.locator('[data-tool=inventory]').tap();
      await panel.locator('.item-row [data-tool=plus]').first().tap();
      await panel.locator('[data-tool=confirmItems]').tap();
      await panel.waitFor({state:'hidden'});
      assert.equal(await body.locator('.item-count').first().inputValue(),'4');
      await page.locator('[data-act=cargoDone]:visible').tap();
      await page.locator('.trip-date').waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
