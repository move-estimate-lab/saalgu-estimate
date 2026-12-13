// Requires a local Vite server (DEV_ORIGIN), Playwright Chromium and Poppler pdftotext.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');

const inventory = [
  '식탁 · 상판 길이 180cm', '양문형 냉장고 · 4도어', '거실 소파 · 3인용', '원목 책상 · 가로 140cm',
  '침대 프레임 · 퀸', '매트리스 · 퀸', '침대 옆 협탁', '서랍장 · 5단, 가로 120cm · 비고: 맨 위 서랍에는 유리가 끼워져 있어 운반 전에 분리하고 새집에서는 작은방 창문 옆으로 옮겨 주세요.', '전신 거울 · 높이 170cm',
  '슬라이딩 옷장 · 비고: 긴 문짝과 내부 선반을 따로 포장하고 도착지 안방에 다시 설치 요청',
  '작업 의자', '원목 책장 · 5단', '모니터 · 32인치', '데스크톱 본체', '복합기', '무선 청소기',
  '세탁기 · 드럼형', '건조기 · 직렬 설치', '전자레인지', '에어프라이어', '식기세척기',
  '주방 수납장 · 상부 유리장 포함', '커피 머신', '전기 오븐', '식탁 의자', '그릇 상자 · 비고: 파손 주의',
  '거실 테이블', '거실장 · 가로 200cm', '텔레비전 · 65인치',
  '접이식 파티션 · 비고: 원목 프레임 안쪽의 유리 세 장은 분리 후 각각 완충재로 포장 요청. 유리 모서리가 깨지지 않게 받침을 넣고 새집 서재에서 원래 순서대로 조립해 주세요.',
  '공기청정기', '스탠드 조명', '원형 러그', '벤치 의자', '아기 침대', '아기 욕조', '유모차',
  '키보드 악기 · 88건반', '악기 받침대', '스피커 한 쌍', '자전거', '캠핑 테이블', '캠핑 의자',
  '철제 선반 · 4단', '계절 옷 상자', '겨울 이불 가방', '책 상자', '화분 · 높이 120cm',
];
async function verifyInventoryTypography(table) {
  const sizes = await table.locator('tbody tr').first().evaluate(row =>
    ['.cargo-name', '.cargo-spec', '.cargo-quantity'].map(selector =>
      getComputedStyle(row.querySelector(selector)).fontSize));
  assert.equal(sizes[0], sizes[1], '품목명과 규격의 본문 크기');
  assert.equal(sizes[0], sizes[2], '품목명과 수량의 본문 크기');
}

(async () => {
  const {DEV_ORIGIN, EXPORT_DIR, CHROME, PW} = process.env;
  assert(['127.0.0.1','localhost'].includes(new URL(DEV_ORIGIN).hostname));
  const dir = EXPORT_DIR || await fs.mkdtemp(path.join(os.tmpdir(), 'quote-paper-'));
  const browser = await require(PW || 'playwright').chromium.launch({executablePath:CHROME});
  try {
    for (const [kind, items] of [['short',inventory.slice(0,2)], ['long',inventory], ['priced',inventory]]) {
      const page = await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true});
      await page.goto(DEV_ORIGIN);
      await page.locator('[data-key=size]').first().waitFor();
      await page.evaluate(async ({items, storage}) => {
        const {d} = await import('/src/features/estimate/model/draft.js');
        const {stage} = await import('/src/features/navigation/model/stages.ts');
        const {questionFlow} = await import('/src/features/navigation/model/question-flow.js');
        const {draw} = await import('/src/app/render.tsx');
        Object.assign(d, {
          size:storage?'21~45평':'11~20평', type:storage?'보관이사':'일반이사',
          storagePacking:storage?'포장이사':'', date:'2027-02-03', pickupDate:storage?'2027-02-09':'',
          a0:'서울 마포구 월드컵로 120', detail0:'201호', f0:'2', way0:'계단',
          a1:'서울 서대문구 연희로 48', detail1:'503호', f1:'5', way1:'엘리베이터',
          inventory:items.map((description,i) => ({name:'기타',description,count:i%7===4?2:1})),
        });
        questionFlow.step = stage.review;
        draw(false);
        window.print = () => {};
      }, {items, storage:kind!=='short'});
      if (EXPORT_DIR && kind === 'long')
        await page.locator('.review-answers .review-route').screenshot({path:path.join(dir,'screen-route.png')});
      await page.locator('main [data-tool=quote]').first().click();
      await page.locator('#quoteTools [data-tool=exportQuote]').click();
      await verifyInventoryTypography(page.locator('.export-preview .export-cargo'));
      if (kind === 'priced') await page.getByRole('checkbox',{name:'살구 예상 금액 포함'}).check();
      await page.evaluate(() => Object.defineProperty(navigator, 'canShare', {configurable:true, value:()=>false}));
      const fileEvent = page.waitForEvent('download');
      await page.getByRole('button',{name:'PDF 저장하기',exact:true}).click();
      await (await fileEvent).saveAs(path.join(dir, kind+'-share.pdf'));
      await page.locator('.export-more summary').click();
      await page.getByRole('button',{name:'인쇄 · PDF 저장'}).click();
      await page.emulateMedia({media:'print'});
      const sheet = page.locator('.estimate-print');
      await sheet.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await verifyInventoryTypography(sheet.locator('.export-cargo'));
      const positions = await sheet.locator('.export-cargo tbody tr').evaluateAll(rows => rows.map(row => {
        const name = row.querySelector('.cargo-name').getBoundingClientRect();
        const count = row.querySelector('.cargo-quantity');
        const range = document.createRange();
        range.selectNodeContents(count);
        const quantity = range.getBoundingClientRect();
        const note = row.querySelector('.cargo-remark')?.getBoundingClientRect();
        return {right: quantity.right, noteBelow: !note || note.top >= name.bottom, aligned: Math.abs(name.top-quantity.top)<4};
      }));
      assert(positions.every(row => row.aligned && row.noteBelow && Math.abs(row.right-positions[0].right)<2));
      const file = path.join(dir, kind+'.pdf');
      await page.pdf({path:file, format:'A4', printBackground:true, preferCSSPageSize:true});
      const pages = execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'}).split('\f').filter(p=>p.trim());
      assert(kind==='short' ? pages.length===1 : pages.length>1);
      const tight = value => value.replace(/\s/g,'');
      const compactPages = pages.map(tight);
      const flattened = compactPages.join('\f');
      let preceding = -1;
      const cargoPages = new Set();
      for (const [index,item] of items.entries()) {
        const [label, note] = item.split(' · 비고: ');
        const name = label.split(' · ')[0];
        const printedLabel = tight(label.replace(' · ', ' '));
        const number = compactPages.findIndex(pageText => pageText.includes(printedLabel));
        assert(number >= 0 && (!note || compactPages[number].includes(tight(note))), '품목과 비고 페이지: '+item);
        const line = pages[number].split('\n').find(line => tight(line).startsWith(tight(name)));
        assert(line && tight(line).endsWith((index%7===4?2:1)+'개'), '품목 첫 줄의 수량: '+item);
        const position = flattened.indexOf(printedLabel);
        assert(position > preceding && position === flattened.lastIndexOf(printedLabel), '품목 순서 또는 중복: '+item);
        cargoPages.add(number);
        preceding = position;
      }
      for (const [index,text] of compactPages.entries()) {
        assert.equal(text.includes('짐목록'), cargoPages.has(index), '목록 제목과 품목이 같은 페이지에 있어야 함');
        assert(text.endsWith((index+1)+'/'+pages.length), '현재 페이지와 전체 페이지 수');
      }
      for (const label of ['층수2층운반계단이용', '층수5층운반엘리베이터이용']) assert(flattened.includes(label));
      assert.equal(/만\s*원/.test(flattened), kind === 'priced');
      if (kind === 'priced') {
        const pricePage = compactPages.find(text => text.includes('금액내역'));
        assert(pricePage.includes('거리') && pricePage.includes('차량'), '예상 금액과 산출 조건은 함께 표시');
      }
      console.log(kind,items.length+'종',pages.length+'페이지');
      await page.close();
    }
  } finally {
    await browser.close();
    if (!EXPORT_DIR) await fs.rm(dir,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
