const assert = require('node:assert/strict');

// A customer who knows the building rules may still need advice about a vehicle.
// Look for visible choices only. Never use the full quote to decide how to proceed.
function buildingRevisit(van) {
  return {
    id: van ? 'van-revisit-access' : 'pack-revisit-access',
    async run(a) {
      const address = async (i) => {
        await a.input(
          'street' + i,
          /동네나 주소/,
          i ? '서울 서대문구 연희로 48' : '서울 마포구 월드컵로 120',
        );
        await a.input('unit' + i, /예\) 101동/, i ? '303호' : '201호');
      };
      if (van) {
        await a.hit('van', /^용달/);
        await address(0);
        await address(1);
        await a.hit('crew', /^집 안까지/);
      } else {
        await a.hit('size', /^11~20평/);
        await a.hit('pack', /^포장부터/);
        await a.hit('day', /^아직 미정/);
      }
      for (const i of [0, 1]) {
        if (!van) await address(i);
        await a.icon('floor' + i, '층수 보내기');
        await a.hit('unsure' + i, /^상담 후 결정/);
        const reply = await a.record('cue' + i);
        const hints = reply.controls.filter((c) => /관리실.*엘리베이터.*문의/.test(c.text));
        assert.equal(hints.length, i ? 0 : 1);
        await a.shot(i ? 'second-stop' : 'first-stop');
        await a.hit('skip' + i, /^전할 말 없어요/);
      }
      if (van) {
        await a.hit('later', /^나중에 정/);
        for (const step of ['day', 'time', 'ride']) await a.hit(step, /^아직 미정/);
      } else {
        await a.hit('none', /^큰 짐은 없어요/);
        await a.hit('boxes', /^없어요$/);
      }
      await a.see('preview', /출발지 운반/);
      await a.hit('save', /^이 기기에 저장$/);
      await a.see('saved', /저장함/);
      await a.revisit();
      await a.see('priorities', /출발지 운반/);
      await a.hit('checks', /^확인할 항목 \d+\s*개/);
      const shown = await a.record('check-instructions');
      assert.equal(shown.text.split('관리사무소에').length - 1, 1);
      await a.shot('instructions');
      await a.hit('check-access', /^출발지 건물 운반 규정/);
      await a.see('edit', /이삿짐 운반 불가/);
      await a.shot('access');
      await a.back();
      await a.hit('check-again', /^출발지 건물 운반 규정/);
      await a.hit('restriction', van ? /^엘리베이터 없음$/ : /^이삿짐 운반 불가$/);
      const next = await a.record('next-stop');
      assert.doesNotMatch(next.text, /출발지 건물 운반 규정/);
      assert.match(next.text, /도착지 건물 운반 규정/);
      await a.shot('next-stop');
      await a.hit('resave', /^이 기기에 저장$/);
      await a.see('confirmed', /저장함/);
      await a.resume();
      await a.finish({
        facts: [
          ['건물 조건', van ? /엘리베이터\s*없음/ : /엘리베이터\s*이삿짐 운반 불가/],
          ['다른 주소', /연희로 48.*303호.*3층/],
        ],
        absent: [['근거 없는 장비', /사다리차|스카이차/]],
      });
      // The unresolved decision is visible in both ways of asking for
      // advice. Do not enter contact details or submit either form.
      await a.hit('callback', /나중에 전화받기/);
      const call = await a.record('call-context');
      assert.match(call.text, /이사 정보 확인.*출발지 운반 방법/);
      assert.match(call.text, /필수 항목에 동의해요/);
      await a.shot('callback');
      await a.back();
      await a.hit('consult', /이 조건으로 상담받기|^상담받기$/);
      const contact = await a.record('contact-context');
      assert.match(contact.text, /이사 정보 확인.*출발지 운반 방법/);
      assert.match(contact.text, /필수 항목에 동의해요/);
      await a.shot('contact');
    },
    checkVersions([revised, original, ...more]) {
      assert(!more.length);
      assert.notEqual(revised.id, original.id);
      assert.equal(original.data.lift0, undefined);
      assert.equal(revised.data.lift0, van ? '없어요' : '있어요');
      assert.equal(revised.data.use0, van ? undefined : '불가능해요');
      assert.equal(revised.data.way0, '상담 후 결정');
      for (const key of ['way1', 'a1', 'detail1', 'f1', 'date', 'looseItemStatus', 'inventory', 'type'])
        assert.deepEqual(revised.data[key], original.data[key], key);
    },
  };
}

module.exports = { buildingRevisit };
