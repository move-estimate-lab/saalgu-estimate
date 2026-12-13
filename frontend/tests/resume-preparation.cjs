// No knowledge of controls hidden below the fold, no programmatic scrolling,
// no hidden names and no intake. A missing control ends the attempt.
const assert = require('node:assert/strict');
const { buildingRevisit } = require('./support/building-revisit.cjs');
const { runTask } = require('./support/task-browser.cjs');
const { PW, WK, CHROME, ORIGIN, SHOTS, SIZES } = process.env;
const sizes = (SIZES || '320x480,390x800,1280x900').split(',').map((size) => {
  const [width, height] = size.split('x').map(Number);
  return { width, height };
});
const later = /^아직 미정/;

function correction(van) {
  return {
    id: van ? 'van-revisit-kind' : 'pack-revisit-kind',
    async run(a) {
      if (van) await a.hit('start', /^용달/);
      else {
        await a.hit('size', /^11~20평/);
        await a.hit('service', /^포장부터/);
        await a.hit('date', later);
      }
      await a.hit('origin', /^나중에 입력/);
      await a.hit('destination', /^나중에 입력/);
      if (van) await a.hit('carry', /^차량만/);
      await a.hit('open-list', /^짐 추가/);
      await a.hit('washer', /^세탁기$/);
      await a.hit('know-size', /^규격만 입력/);
      await a.hit('capacity', /^8kg$/);
      await a.hit('add', /^담기$/);
      await a.hit('items', /담기 완료$/);
      await a.shot('after-items');
      if (van) {
        await a.hit('date', later);
        await a.hit('time', later);
        await a.hit('ride', later);
      } else {
        await a.hit('recall', /^큰 짐은 이게 전부/);
        await a.hit('boxes', /^없어요$/);
      }
      await a.see('first-estimate', /세탁기 종류/);
      await a.shot('before');
      await a.hit('save', /^이 기기에 저장$/);
      await a.see('saved', /저장함/);
      await a.revisit();
      await a.see('return', /세탁기 종류/);
      await a.shot('return');
      await a.hit('check', /^확인할 항목 \d+\s*개/);
      await a.see('guidance', /앞쪽 문|위쪽 뚜껑/);
      await a.shot('how');
      await a.hit('edit-kind', /^세탁기 종류/);
      await a.hit('drum', /^드럼세탁기$/);
      await a.see('confirmed-capacity', /8kg/);
      await a.shot('kept');
      await a.hit('apply', /^목록 반영하기$/);
      await a.see('revised', /확인할 항목/);
      await a.shot('revised');
      await a.hit('save-revision', /^이 기기에 저장$/);
      await a.see('saved-again', /저장함/);
      await a.revisit();
      await a.hit('review', /^견적 다시 보기/);
      await a.finish({
        facts: [['드럼 8kg', /드럼세탁기\s*8kg/]],
        absent: [['재질문', /세탁기 종류|세탁기 규격/]],
      });
      await a.hit('consult', /이 조건으로 상담받기|^상담받기$/);
      await a.see('contact', /전화받을 번호|010부터 입력|연락처/);
      await a.shot('contact');
    },
    checkVersions(plans) {
      assert.equal(plans.length, 2);
      const [latest, original] = plans;
      assert.notEqual(latest.id, original.id);
      assert.equal(original.data.inventory[0].sizeOnly, '8kg');
      assert.match(latest.data.inventory[0].description, /드럼.*8kg/);
      assert.deepEqual({ ...latest.data, inventory: null }, { ...original.data, inventory: null });
    },
  };
}

(async () => {
  const browser = await require(PW)[WK ? 'webkit' : 'chromium'].launch({ executablePath: WK || CHROME });
  const blocked = [];
  try {
    for (const viewport of sizes)
      for (const scenario of [
        correction(false),
        correction(true),
        buildingRevisit(false),
        buildingRevisit(true),
      ]) {
        const row = await runTask(browser, {
          url: new URL(ORIGIN),
          viewport,
          scenario,
          out: SHOTS,
        });
        console.log(row.id, row.status, row.taps, row.blocked || '', row.errors[0] || '');
        if (row.status !== 'passed' || row.errors.length) blocked.push(row.id);
      }
    assert.deepEqual(blocked, []);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
