const {chooseDate} = require('./calendar-field.cjs');
const {continueCarryDetails} = require('./carry-steps.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {addCargo} = require('./add-cargo.cjs');
const {openManualFloor} = require('./manual-floor.cjs');

(async () => {
  const {PW, WK, CHROME, ORIGIN} = process.env;
  const browser = await require(PW || 'playwright')[WK ? 'webkit' : 'chromium'].launch({executablePath: WK || CHROME});
  const dir = process.env.EXPORT_DIR || await fs.mkdtemp(path.join(os.tmpdir(), 'quote-export-'));
  async function verifyExport(storage) {
    const page = await browser.newPage({viewport: {width: 360, height: 740}, isMobile: true, hasTouch: true});
    page.setDefaultTimeout(5000);
    await page.clock.setFixedTime(new Date('2030-02-03T12:00:00+09:00'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const tap = selector => page.locator(selector + ':visible').first().click();
    const act = name => tap('[data-act=' + name + ']');
    const panel = page.locator('#quoteTools[open]');
    const stored = panel.locator('.saved-item [data-tool=exportQuote]').first();
    async function download(label, extension, fileBase) {
      const event = page.waitForEvent('download');
      await panel.getByRole('button', {name: label}).click();
      const file = await event;
      assert.equal(path.extname(file.suggestedFilename()), '.' + extension);
      const out = path.join(dir, fileBase + '.' + extension);
      await file.saveAs(out);
      return fs.readFile(out);
    }
    await page.goto(ORIGIN);
    await tap('[data-value="11~20평"]');
    const service = storage ? '포장이사' : '일반이사';
    await tap('[data-value="' + service + '"]');
    if (storage) {
      await act('addStorage');
      await act('storeToday');
      await chooseDate(page, page.locator('[data-field=pickupDate]'), '2030-02-09');
      await act('next');
    } else {
      await tap('#dateValue');
      await tap('[data-tool=day]:enabled');
      await tap('[data-tool=applyDay]');
    }
    await act('manualAddress');
    await page.locator('#manual').fill('서울 마포구 월드컵로 120');
    await act('useManual');
    await page.locator('[data-unit-address]').fill('201호');
    await openManualFloor(page);
    await page.locator('#floorValue').fill('2');
    await act('showCarry');
    await act('stairsOnly');
    await continueCarryDetails(page);
    await act('manualAddress');
    await page.locator('#manual').fill('서울 서대문구 연희로 48');
    await act('useManual');
    await page.locator('[data-unit-address]').fill('503호');
    await openManualFloor(page);
    await page.locator('#floorValue').fill('5');
    await act('showCarry');
    await act('liftRide');
    await continueCarryDetails(page);
    await tap('.review-answers [data-tool=inventory]');
    await addCargo(page, '책상');
    await tap('[data-item-icon=냉장고]');
    const choice = page.locator('#choiceSheet');
    for (const name of ['양문형냉장고', '4도어', '담기']) await choice.getByRole('button', {name,exact:true}).click();
    await tap('#quoteTools [data-tool=confirmItems]');
    await act('contactSection');
    await page.locator('[data-person=name]').fill('비공개신청자');
    await page.locator('[data-person=phone]').fill('01000000000');
    await tap('main [data-tool=quote]');
    await tap('#quoteTools [data-tool=exportQuote]');
    const preview = panel.locator('.export-preview');
    const priceControl = panel.getByRole('checkbox', {name:'살구 예상 금액 포함'});
    await page.evaluate(() => {
      window.print = () => {};
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function(value, ...args) {
        window.drawnLabels.push(value);
        return draw.call(this, value, ...args);
      };
      window.drawnLabels = [];
    });
    if (!WK) await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    async function checkFiles(priced, id, unit) {
      if (storage) id = 'storage-' + id;
      assert.equal(await priceControl.isChecked(), priced);
      const verify = text => {
        for (const expected of ['서울 마포구 월드컵로 120', unit, '계단', service, '연희로 48', '503호', '엘리베이터', '양문형냉장고', '4도어', '책상']) assert(text.includes(expected), expected);
        assert.match(text, /2030년 2월 3일/);
        if (storage) {
          assert.match(text, /(?:짐 )?맡기는 날/);
          assert.match(text, /(?:짐 )?받는 날/);
          assert.match(text, /2030년 2월 9일/);
        } else {
          assert.match(text, /이사 (?:날짜|일정)/);
          assert.doesNotMatch(text, /(?:짐 )?받는 날/);
        }
        assert.doesNotMatch(text, /비공개신청자|01000000000/);
        if (priced) {
          assert.match(text, /금액 내역/);
          assert.match(text, /만 원/);
        } else {
          assert.doesNotMatch(text, /살구|금액|만 원|비용|미반영|할증|기본 운송/);
        }
      };
      if (!await panel.locator('.export-more').evaluate(el => el.open)) await panel.locator('.export-more summary').click();
      const previewText = await preview.innerText();
      verify(previewText);
      if (priced && !id.includes('saved')) {
        const rowValues = rows => rows.map(row => [
          row.querySelector('b').textContent, row.querySelector(':scope > span').textContent,
        ]);
        const screen = page.locator('main .review-answers .review-stop-row');
        assert.deepEqual(await preview.locator('.review-stop-address').allTextContents(),
          await page.locator('main .review-answers .review-stop-address').allTextContents());
        assert.deepEqual(await preview.locator('.review-stop-row').evaluateAll(rowValues), await screen.evaluateAll(rowValues));
      }
      const order = ['출발지','도착지','이사 방식',storage ? '맡기는 날':'이사 일정','짐 목록'];
      const positions = order.map(label => previewText.indexOf(label));
      assert(positions.every((position, i) => position >= 0 && (!i || position > positions[i-1])));
      assert.equal(await preview.locator('.review-route .stop').count(), 2);
      assert.equal(await preview.locator('button, input, select, summary, a').count(), 0);
      let copied;
      if (!WK) {
        await panel.getByRole('button', {name:'내용 복사'}).click();
        copied = await page.evaluate(() => navigator.clipboard.readText());
        verify(copied);
        if (process.env.EXPORT_DIR) await fs.writeFile(path.join(dir, id + '.clipboard.txt'), copied);
        assert.equal(await panel.locator('.estimate-export [role=status]').count(), 0);
        assert.doesNotMatch(await panel.innerText(), /복사했어요|파일에 담길/);
      }
      await page.evaluate(() => {window.drawnLabels = [];});
      const png = await download(/이미지 저장/, 'png', id);
      assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
      const imageText = await page.evaluate(() => window.drawnLabels.join('').replace(/\s/g, ''));
      for (const text of ['출발지', '계단', '짐 목록']) assert(imageText.includes(text.replace(/\s/g,'')), text);
      assert.equal(imageText.includes('금액내역'), priced);
      const plain = (await download(/텍스트 저장/, 'txt', id)).toString('utf8').replace(/^\uFEFF/, '');
      verify(plain);
      if (!WK) assert.equal(copied, plain);
      const textPositions = order.map(label => plain.indexOf(label === '이사 일정' ? '이사 날짜' : label));
      assert(textPositions.every((position, i) => position >= 0 && (!i || position > textPositions[i-1])));
      await panel.getByRole('button', {name:'인쇄 · PDF 저장'}).click();
      await page.emulateMedia({media:'print'});
      verify(await page.locator('.estimate-print').innerText());
      assert.equal(await panel.isVisible(), false);
      if (!WK) await page.pdf({path:path.join(dir, id + '.pdf'), format:'A4', printBackground:true});
      await page.emulateMedia({media:'screen'});
      await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    }
    await checkFiles(false, 'conditions', '201호');
    await priceControl.check();
    await checkFiles(true, 'estimate', '201호');
    const savedAmount = await preview.locator('.export-amount').innerText();
    await priceControl.uncheck();
    await checkFiles(false, 'conditions-again', '201호');
    await page.goBack();
    await tap('#quoteTools [data-tool=savePlan]');
    await stored.waitFor();
    await tap('#quoteTools [data-tool=close]');
    await act('unit0');
    await page.locator('[data-field=detail0]').fill('305호');
    await page.getByRole('button', {name:'다음', exact:true}).tap();
        await page.getByRole('button', {name:'수정 저장하기', exact:true}).tap();
    await act('transport0');
    await tap('[data-act=ladder]');
    await continueCarryDetails(page);
    await tap('main [data-tool=quote]');
    await tap('#quoteTools [data-tool=exportQuote]');
    assert.equal(await priceControl.isChecked(), false);
    await priceControl.check();
    assert.notEqual(await preview.locator('.export-amount').innerText(), savedAmount);
    assert.match(await preview.innerText(), /305호/);
    const picker = panel.locator('.share-estimate-trigger');
    await picker.click();
    const choices = panel.getByRole('group', {name:'공유할 견적 선택'}).getByRole('button');
    assert.equal(await choices.count(), 2);
    await choices.nth(1).click();
    assert.match(await preview.innerText(), /201호/);
    assert.equal(await priceControl.isChecked(), false);
    await priceControl.check();
    assert.equal(await preview.locator('.export-amount').innerText(), savedAmount);
    await picker.click();
    await choices.first().click();
    assert.match(await preview.innerText(), /305호/);
    await page.goBack();
    await tap('#quoteTools [data-tool=close]');
    await tap('header [data-tool=more]');
    await tap('#quoteTools [data-tool=library]');
    await stored.click();
    assert.match(await preview.innerText(), /201호/);
    assert.doesNotMatch(await preview.innerText(), /305호/);
    await checkFiles(false, 'saved-conditions', '201호');
    await priceControl.check();
    await checkFiles(true, 'saved-estimate', '201호');
    assert.equal(await preview.locator('.export-amount').innerText(), savedAmount);
    await page.goBack();
    await stored.waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(storage ? '보관 일정 및 내보내기 통과' : '이사 날짜 및 내보내기 통과');
  }
  try {
    await verifyExport(false);
    await verifyExport(true);
  } finally {
    await browser.close();
    if (!process.env.EXPORT_DIR) await fs.rm(dir, {recursive:true, force:true});
  }
})().catch(error => {console.error(error);process.exitCode=1;});
