const { home, defer, streetLater, askLater, desk, looseNone, confirm, vehicle, help, crew, types, house, routesLater, skipToCargo, van, vanEnd, unknownItem, boxes, confirmPacking, location } = require('./customer-steps.cjs');
const { extendedTasks } = require('./extended-tasks.cjs');

// Give each visitor the same information. Whether they enter it depends on the
// visible controls, not the URL or advance knowledge of the next question.
function vanTimingTask(id) {
  const timeField = /예\).*시/;
  const ride = /^(?:동승 )?희망$/;
  const requested = [
    ['동승 요청', /동승 · 희망/],
    ['시각', /오전 8시/],
  ];
  const showsTime = (frame) => frame.controls.some((c) => c.field && timeField.test(c.text));
  return {
    id,
    async run(a) {
      await van(a, vehicle);
      await unknownItem(a, desk);
      await a.hit('advance', /담기 완료$/);
      if (id !== 'date-first') {
        let frame = await a.record('dateOptions');
        const question = /픽업 시간·동승.*\?/;
        if (id === 'van-ride-asked' && frame.controls.some((c) => question.test(c.text))) {
          await a.hit('tripQuestion', question);
          frame = await a.record('expanded');
        }
        if (showsTime(frame)) {
          await a.input('time', timeField, '오전 8시', false);
          await a.hit('ride', ride);
        }
      }
      await a.hit('date', /^아직 미정이에요/);
      const next = await a.record('afterDate');
      if (showsTime(next)) {
        await a.input('time', timeField, '오전 8시', true);
        await a.hit('ride', ride);
      }
      // A date-first visitor stops on the first estimate. An explicit recovery
      // action is useful but must never count as a recorded request.
      const offered = id === 'date-first' && next.controls.some((c) => c.text.includes('픽업·동승 입력'));
      await a.finish({
        facts: [['책상', /책상/], ...(offered ? [] : requested)],
        observations: offered ? requested : [],
        absent: [['동승 거절로 기록', /따로 이동/]],
      });
    },
  };
}

const scenarios = [
  ...[true, false].map((save) => ({
    id: save ? 'revisit-add' : 'revisit-cancel',
    async run(a) {
      await skipToCargo(a, 'normal');
      await unknownItem(a, desk);
      await a.hit('saveList', /담기 완료$/);
      await a.hit('bookmark', /^이 기기에 저장$/);
      await a.see('saved', /저장함/);
      await a.resume();
      await a.hit('reopenList', /짐 목록.*책상/);
      await unknownItem(a, /^세탁기$/);
      await a.see('draft', /세탁기 1/);
      if (save) await a.hit('apply', /^목록 반영하기$/);
      else await a.back();
      await a.see('afterEdit', /예상 이사 비용/);
      await a.reload();
      await a.finish({
        facts: [
          ['책상', /책상/],
          ['방식', /일반이사/],
          ['수량', save ? /총 2개/ : /책상\s*규격 미정\s*1\s*개/],
          ...(save ? [['세탁기', /세탁기/]] : []),
        ],
        absent: save ? [] : [['취소한 세탁기', /세탁기/]],
      });
    },
  })),
  ...['date-first', 'van-no-disclosures', 'van-ride-asked'].map(vanTimingTask),
  ...[0, 3, 'unknown', 'later'].map((amount) => ({
    id: 'box-' + amount,
    async run(a) {
      await skipToCargo(a);
      await boxes(a, amount);
      await a.finish({
        facts: [
          ['큰 짐 없음', /큰 짐 · 없어요/],
          [
            '잔짐 답변',
            amount === 0
              ? /잔짐 · 없어요/
              : amount === 3
                ? /잔짐 · 약 3박스/
                : amount === 'later'
                  ? /잔짐 · 나중에 확인/
                  : /잔짐 · 있어요 · 수량 미정/,
          ],
        ],
      });
    },
  })),
  ...['normal', 'semi'].flatMap((mode) =>
    [false, true].map((edit) => ({
      id: mode + (edit ? '-repair' : '-asked'),
      async run(a) {
        await skipToCargo(a, mode);
        await a.see('afterRoute', /짐 추가/);
        if (edit) {
          await a.hit('defer', askLater);
          await a.hit('addAfterReview', /짐 추가/);
          await unknownItem(a, desk);
          await a.hit('apply', /^목록 반영하기$/);
        } else {
          await unknownItem(a, desk);
          await a.hit('confirm', /담기 완료$/);
        }
        await a.finish({
          facts: [
            ['방식', types[mode]],
            ['책상', /책상/],
          ],
        });
      },
    })),
  ),
  {
    id: 'specific-washer',
    async run(a) {
      await van(a, help);
      await a.hit('openItems', /^짐 추가/);
      await a.hit('washer', /^세탁기$/);
      await a.hit('drum', /^드럼세탁기/);
      await a.hit('weight', /^10kg$/);
      await a.hit('increase', /^\+$/);
      await a.hit('add', /^담기$/);
      await a.hit('next', /담기 완료$/);
      await vanEnd(a, '오후 3시 30분', /^(?:동승 )?희망$/);
      await a.finish({
        facts: [
          ['수량과 규격', /드럼세탁기\s*10kg\s*2개/],
          ['함께 운반', /함께 운반/],
          ['희망 시각', /오후 3시 30분/],
          ['동승', /동승 · 희망/],
        ],
      });
    },
  },
  {
    id: 'crew-no-date',
    async run(a) {
      await van(a, crew);
      await unknownItem(a, /^침대$/);
      await a.hit('finish', /담기 완료$/);
      await vanEnd(a);
      await a.finish({
        facts: [
          ['침대', /침대/],
          ['업체 운반', /업체 운반|인력|집 안|기사님 운반/],
        ],
      });
    },
  },
  {
    id: 'storage-rough',
    async run(a) {
      await house(a, 'pack', /^46평/);
      await a.hit('store', /^보관 후/);
      await a.hit('start', defer);
      await a.hit('end', defer);
      await a.input('duration', /예\) 2주/, '2주');
      await a.hit('start-time', defer);
      await a.hit('arrival-time', defer);
      await routesLater(a);
      await boxes(a, 3);
      await a.finish({
        facts: [
          ['보관 기간', /2주/],
          ['박스', /3박스/],
          ['보관', /보관 포함/],
        ],
      });
    },
  },
  {
    id: 'catalog-chair',
    async run(a) {
      await skipToCargo(a);
      await a.hit('openItems', /^짐 추가/);
      await a.hit('catalog', /품목 추가/);
      await a.input('search', /이름이나 규격/, '의자', false);
      await a.hit('chair', /^의자$/);
      await a.hit('variant', /^사무용의자/);
      await a.hit('add', /^담기$/);
      await confirmPacking(a);
      await a.finish({ facts: [['의자 종류', /사무용의자/]] });
    },
  },
  {
    id: 'aircon-late',
    async run(a) {
      await skipToCargo(a);
      await unknownItem(a, desk);
      await a.hit('confirm', /담기 완료$/);
      const reminder = await a.record('recall');
      if (/에어컨도 (?:함께 )?옮기세요/.test(reminder.text)) {
        await a.hit('backToItems', /더 담을/);
        await a.hit('aircon', /^에어컨$/);
        await a.hit('type', /^벽걸이에어컨/);
        await a.hit('add', /^담기$/);
        await confirmPacking(a);
      } else if (reminder.controls.some((c) => confirm.test(c.text))) {
        await a.hit('confirm', confirm);
        await a.hit('loose', looseNone);
      }
      await a.finish({
        facts: [
          ['책상', /책상/],
          ['에어컨', /벽걸이에어컨/],
        ],
      });
    },
  },
  {
    id: 'rush-large',
    async run(a) {
      await house(a, 'pack', /^46평/);
      await a.hit('later', defer);
      await routesLater(a);
      await a.hit('itemsLater', askLater);
      await a.finish({ facts: [['평수', /46평 이상/]], absent: [['없는 짐 자동 입력', /짐 · 없어요/]] });
    },
  },

  {
    id: 'ready-to-choose',
    async run(a) {
      await house(a, 'later', /평수를 잘/);
      await a.hit('date', defer);
      await routesLater(a);
      await unknownItem(a, desk);
      await a.hit('review', /담기 완료$/);
      await a.hit('pickQuote', /^반포장이사.*선택/);
      await a.hit('bookmark', /^이 기기에 저장$/);
      await a.see('saved', /저장함/);
      await a.resume();
      await a.finish({
        facts: [
          ['방식 변경', /반포장이사/],
          ['책상 유지', /책상/],
          ['평수 미정', /평수 미정|평수.*모르/],
        ],
      });
    },
  },
  {
    id: 'empty-van',
    async run(a) {
      await van(a, vehicle);
      await a.hit('deferItems', /^나중에 정/);
      await vanEnd(a, undefined, /따로 이동/);
      await a.finish({
        facts: [
          ['차량만', /차량만|차량 운송/],
          ['따로 이동', /동승 · 따로 이동/],
        ],
        absent: [
          ['임의 짐 확정', /짐 · 없어요/],
          ['차량만인데 작업자 추가', /함께 들 사람/],
        ],
      });
    },
  },
  {
    id: 'add-many',
    async run(a) {
      await skipToCargo(a);
      for (const choice of [/^냉장고$/, /^세탁기$/, /^침대$/, /^소파$/, /^책상$/])
        await unknownItem(a, choice);
      await confirmPacking(a);
      await a.finish({
        facts: [
          ['수량', /총 5개/],
          ...['냉장고', '세탁기', '침대', '소파', '책상'].map((name) => [name, new RegExp(name)]),
        ],
      });
    },
  },
  {
    id: 'switch-after-quote',
    async run(a) {
      await skipToCargo(a, 'later');
      await unknownItem(a, desk);
      await a.hit('review', /담기 완료$/);
      await a.hit('pickQuote', /^포장이사/);
      await a.hit('largeConfirm', confirm);
      await a.hit('boxLater', /나중에 확인할게요/);
      await a.reload();
      await a.finish({
        facts: [
          ['방식 변경', /평.*포장이사/],
          ['짐 유지', /책상/],
          ['미룬 잔짐', /잔짐 · 나중에 확인/],
        ],
        absent: [['잔짐 수량 임의 확정', /잔짐 · 없어요/]],
      });
    },
  },
  {
    id: 'interrupted-items',
    async run(a) {
      await skipToCargo(a);
      await unknownItem(a, desk);
      await a.record('beforeClose');
      await a.resume();
      await unknownItem(a, /^침대$/);
      await confirmPacking(a, true);
      await a.finish({
        facts: [
          ['이전 품목', /책상/],
          ['추가 품목', /침대/],
          ['잔짐 수량 미정', /잔짐 · 있어요 · 수량 미정/],
        ],
      });
    },
  },
  {
    id: 'wrong-size-remove',
    async run(a) {
      await skipToCargo(a);
      await unknownItem(a, /^침대$/);
      await a.hit('remove', /^삭제$/);
      await a.back();
      await boxes(a, 3);
      await a.finish({ facts: [['박스', /3박스/]], absent: [['삭제한 침대', /침대/]] });
    },
  },
  {
    id: 'complex-crew',
    async run(a) {
      await a.hit('van', /^용달/);
      await location(a, 'from', '302호');
      await location(a, 'to', '503호');
      await a.hit('crew', crew);
      await a.icon('accept-floor', '층수 보내기');
      await a.hit('ladder', /^사다리차/);
      await a.input('note', /예\).*경비/, '오전 통행 제한');
      await a.hit('half', /^반지하$/);
      await a.icon('confirmHalf', '층수 보내기');
      await a.hit('stairs', /^계단/);
      await a.hit('noNote', /^전할 말 없어요/);
      await unknownItem(a, /^침대$/);
      await a.hit('confirm', /담기 완료$/);
      await vanEnd(a, undefined, /동승 희망/);
      await a.finish({
        facts: [
          ['출발지 조건', /302호.*3층.*사다리차.*오전 통행 제한/],
          ['도착지 조건', /503호.*반지하.*계단/],
          ['동승', /동승 · 희망/],
          ['침대', /침대/],
        ],
      });
    },
  },
  {
    id: 'different-help',
    async run(a) {
      await house(a, 'normal');
      await a.hit('date', defer);
      await location(a, 'from', '101호');
      await a.icon('confirmGround', '층수 보내기');
      await a.hit('flat', /^계단 없이/);
      await a.hit('two', /^2명/);
      await a.input('note', /예\).*경비/, '경비실 앞에서 만나요');
      await location(a, 'to', '503호');
      await a.icon('confirmFloor', '층수 보내기');
      await a.hit('lift', /^엘리베이터/);
      await a.hit('none', /^없어요$/);
      await a.hit('noNote', /^전할 말 없어요/);
      await a.hit('itemsLater', askLater);
      await a.finish({
        facts: [
          ['1층과 도움', /101호.*1층.*계단 없이.*2명 이상.*경비실 앞/],
          ['5층과 도움', /503호.*5층.*엘리베이터.*함께 들 사람 없음/],
        ],
        absent: [['잘못된 공통 답', /두 곳 모두/]],
      });
    },
  },
  {
    id: 'unsure-helpers',
    async run(a) {
      await house(a, 'normal');
      await a.hit('date', defer);
      await location(a, 'from', '302호');
      await a.icon('floor', '층수 보내기');
      await a.hit('stairs', /^계단/);
      await a.hit('possible', /있지만 몇 명/);
      await a.hit('noNote', /^전할 말 없어요/);
      await location(a, 'to', '503호');
      await a.icon('floor', '층수 보내기');
      await a.hit('lift', /^엘리베이터/);
      await a.hit('unsure', /있을지 모르/);
      await a.hit('noNote', /^전할 말 없어요/);
      await a.hit('itemsLater', askLater);
      await a.finish({
        facts: [
          ['도울 사람 있음', /302호.*도움 가능/],
          ['도움 여부 미정', /503호.*함께 들 사람.*미정/],
        ],
        absent: [['잘못된 공통 답', /두 곳 모두/]],
      });
    },
  },
  {
    id: 'only-destination',
    async run(a) {
      await house(a, 'semi');
      await a.hit('date', defer);
      await a.hit('origin', streetLater);
      await location(a, 'to');
      await a.hit('floorLater', /^층수는 아직/);
      await a.hit('carryLater', /^상담 후 결정/);
      await a.input('note', /예\).*책장/, '엘리베이터는 있지만 이삿짐은 확인 중');
      await a.hit('itemsLater', askLater);
      await a.finish({
        facts: [
          ['도착지 주소', /연희로 48/],
          ['운반 메모', /이삿짐은 확인 중/],
        ],
        absent: [['운반 확정', /엘리베이터 이용/]],
      });
    },
  },
  {
    id: 'guest-changes-mind',
    async run(a) {
      await skipToCargo(a);
      await boxes(a, 3);
      await a.hit('contact', /상담받기$/);
      await a.input('name', /이름 입력/, '테스트', false);
      await a.input('phone', /^010/, '01012', false);
      await a.hit('blur', /평일 저녁/, true);
      await a.see('invalidNumber', /010부터 11자리/);
      await a.shot('validation');
      await a.back();
      await a.hit('save', /^이 기기에 저장$/);
      await a.see('saved', /저장함/);
      await a.resume();
      await a.finish({ facts: [['잔짐', /3박스/]], absent: [['연락처 노출', /01012|테스트/]] });
    },
  },
  ...extendedTasks,
];
module.exports = { scenarios };
