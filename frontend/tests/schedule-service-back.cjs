const assert = require('node:assert/strict');
const { PW, WK, CHROME, ORIGIN, SHOTS } = process.env;

async function check(browser, width) {
  const p = await browser.newPage({viewport:{width,height:740},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const el = q => p.locator(q + ':visible').first();
  const tap = q => el(q).tap();
  const act = name => tap('[data-act='+name+']');
  const choice = value => tap('[data-value="'+value+'"]');
  const summary = '.answer-turn summary';
  const open = async () => { await tap(summary); await act('editService'); await el('.service-editor').waitFor(); };
  const progress = () => p.locator('.question-progress .on').count();
  await p.goto(ORIGIN);
  await choice('11~20평');
  await choice('포장이사');
  await el('#dateQuestion').waitFor();
  const position = await progress();
  for (const mode of ['back','cancel','browser']) {
    const scroll = await p.evaluate(()=>scrollY);
    if (mode === 'cancel') await tap('.last-answer');
    else await open();
    await el('.service-editor').waitFor();
    assert.equal(await progress(),position);
    if (mode !== 'back') await choice('반포장이사');
    if (mode === 'back') await tap('header .back');
    if (mode === 'cancel') await p.getByText('수정 취소',{exact:true}).tap();
    if (mode === 'browser') { await p.reload(); await el('.service-editor').waitFor(); await p.goBack(); }
    await el('#dateQuestion').waitFor();
    await p.waitForTimeout(300);
    assert.match(await el('.last-answer').innerText(), /포장이사/);
    assert.doesNotMatch(await el('.last-answer').innerText(), /반포장이사/);
    assert.equal(await progress(),position);
    assert.equal(await p.locator('.answer-turn details[open]').count(),0);
    assert.equal(await p.evaluate(()=>scrollY),scroll);
  }
  await open();
  await choice('반포장이사');
  if (SHOTS) await p.screenshot({path:SHOTS+'/'+width+'-edit.png'});
  await act('next');
  await el('#dateQuestion').waitFor();
  assert.match(await el('.last-answer').innerText(),/반포장이사/);
  if (SHOTS) await p.screenshot({path:SHOTS+'/'+width+'-saved.png'});
  await act('deferDate');
  await el('.address-search-trigger').waitFor();
  // Save inside a schedule draft. Cancelling the outer edit must undo both.
  await tap(summary);
  await act('edit1');
  await el('#dateQuestion').waitFor();
  await open();
  await choice('일반이사');
  await act('next');
  await el('#dateQuestion').waitFor();
  assert.match(await el('.last-answer').innerText(),/일반이사/);
  await tap('header .back');
  await el('.address-search-trigger').waitFor();
  await tap(summary);
  assert.match(await el('[data-act=editService]').innerText(),/반포장이사/);
  assert.deepEqual(errors,[]);
  console.log(width,'PASS');
  await p.close();
}
(async()=>{
  const browser=await require(PW)[WK?'webkit':'chromium'].launch({executablePath:WK||CHROME});
  try {await Promise.all([320,390].map(width=>check(browser,width)))}
  finally {await browser.close()}
})();
