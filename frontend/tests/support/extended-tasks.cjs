// These paths start without a saved fixture and act on visible controls only.
const {
  house,
  defer,
  routesLater,
  skipToCargo,
  van,
  vanEnd,
  vehicle,
  help,
  crew,
  boxes,
  desk,
  unknownItem,
} = require('./customer-steps.cjs');

async function chooseItem(a, name, ...answers) {
  await a.hit('pick-' + name, new RegExp('^' + name + '(?:$| |\\d)'));
  for (const option of answers) await a.hit('option-' + name, option);
  await a.hit('add-' + name, /^담기$/);
}

async function reachWork(a, small) {
  if (small) await van(a, help);
  else await skipToCargo(a);
  await a.hit('inventory', /^짐 추가/);
  await chooseItem(a, '세탁기', /^워시타워/);
  await chooseItem(a, '냉장고', /^양문형냉장고/, /^4도어$/);
  for (const item of [/^침대$/, /^책상$/, /^소파$/]) await unknownItem(a, item);
  await a.hit('confirm', /담기 완료$/);
  await a.hit('work', /^작업할 짐/);
}

async function seeDestination(a) {
  const frame = await a.record('workOptions');
  if (frame.controls.some((c) => /^도착지 .*보기/.test(c.text))) {
    await a.hit('reveal', /^도착지 .*보기/);
  }
  await a.see('arrivalWork', /도착지에서.*설치/);
}

function multiStop(small, variant) {
  return {
    id: (small ? 'van' : 'pack') + '-work-' + variant,
    async run(a) {
      await reachWork(a, small);
      if (variant !== 'arrival-only') await a.hit('originChoice', /^직접 분해$/);
      await seeDestination(a);
      await a.hit('arrivalChoice', /^설치 요청$/);
      if (variant === 'resume') await a.resume();
      if (variant === 'reload') await a.reload();
      if (variant === 'cancel') {
        await a.back();
        await a.hit('reopen', /^작업할 짐/);
        await a.hit('revised', /^분해 요청$/);
        await seeDestination(a);
        await a.hit('later', /^미정$/, false, /도착지에서.*설치/);
      }
      await a.see('ready', /도착지에서.*설치/);
      await a.shot('work');
      await a.hit('done', /^작업 선택 완료$/);
      if (small) await vanEnd(a, undefined, /따로 이동/);
      else await a.hit('loose', /^없어요$/);
      await a.finish({
        facts: [
          ['짐 5개', /총 5개/],
          ['워시타워', /워시타워/],
          ['도착지', variant === 'cancel' ? /설치 미정/ : /설치 요청/],
          ...(variant === 'arrival-only'
            ? []
            : [['출발지', variant === 'cancel' ? /기사님 분해 요청/ : /직접 분해/]]),
        ],
        absent: [
          ...(variant === 'arrival-only' ? [['자동 분해 지정', /직접 분해|기사님 분해 요청/]] : []),
          ...(variant === 'cancel' ? [['취소한 작업', /직접 분해|설치 요청/]] : []),
        ],
      });
    },
  };
}

function separatedTimes(small, known) {
  return {
    id: (small ? 'van' : 'pack') + '-store-' + known,
    async run(a) {
      if (small) {
        await van(a, vehicle);
        await unknownItem(a, desk);
        await a.hit('list', /담기 완료$/);
      } else await house(a);
      await a.hit('storage', /^보관 후/);
      await a.hit('starts', defer);
      await a.hit('ends', defer);
      await a.input('duration', /예\).*2주/, '한 달');
      if (known !== 'end') await a.input('pickup', /예\).*시/, '오전 8시');
      else await a.hit('unsurePickup', defer);
      if (known === 'both') await a.resume();
      if (known !== 'start') await a.input('delivery', /예\).*시/, '오후 5시');
      else await a.hit('unsureDelivery', defer);
      if (small) await a.hit('ride', /따로 이동/);
      else {
        await routesLater(a);
        await boxes(a, 0);
      }
      await a.finish({
        facts: [
          ['보관', /한 달|30박/],
          ...(known !== 'end' ? [['출발', /오전 8시/]] : []),
          ...(known !== 'start' ? [['도착', /오후 5시/]] : []),
        ],
        absent: [['시간 혼동', /도착 희망 시간[^·]{0,4}오전 8시|출발 희망 시간[^·]{0,4}오후 5시/]],
      });
    },
  };
}

function looseByRoom(known) {
  return {
    id: 'loose-' + known,
    async run(a) {
      await skipToCargo(a);
      await a.hit('noLarge', /^큰 짐은 없어요/);
      await a.hit('breakdown', /^포장한 박스와 남은 짐/);
      await a.input('packed', /미정/, known === 'partial' ? '4' : '0', false);
      if (known === 'rooms') {
        await a.icon('wardrobe', '옷장 늘리기');
        await a.icon('wardrobe', '옷장 늘리기');
      } else if (known === 'zero') {
        await a.hit('boxes', /^박스 수$/);
        await a.input('toPack', /미정/, '0', false);
      }
      await a.shot('measured');
      await a.hit('apply', /^적용$/);
      await a.finish({
        facts: [
          [
            '잔짐 입력',
            { rooms: /이미 포장 0박스.*옷장 2칸/, zero: /잔짐 · 없어요/, partial: /이미 포장 4박스/ }[known],
          ],
        ],
        absent: [
          ['임의 환산', /포장 예정 [1-9]/],
          ...(known === 'partial' ? [['미답을 없음으로 처리', /포장 예정 0박스|잔짐 · 없어요/]] : []),
        ],
      });
    },
  };
}

const extendedTasks = [
  ...[false, true].flatMap((small) =>
    ['resume', 'reload', 'cancel', 'arrival-only'].map((k) => multiStop(small, k)),
  ),
  ...[false, true].flatMap((small) => ['start', 'end', 'both'].map((k) => separatedTimes(small, k))),
  ...['rooms', 'zero', 'partial'].map(looseByRoom),
  ...[vehicle, help, crew].map((rate, i) => ({
    id: ['vehicle', 'shared', 'full'][i] + '-washer',
    async run(a) {
      await van(a, rate);
      await a.hit('inventory', /^짐 추가/);
      await chooseItem(a, '세탁기', /^워시타워/);
      await a.hit('list', /담기 완료$/);
      if (rate !== vehicle) await a.hit('workLater', /^잘 모르겠어요/);
      await vanEnd(a, '오전 10시', /^동승 희망/);
      await a.finish({
        facts: [
          ['워시타워', /워시타워/],
          ['동승', /동승 · 희망/],
          ['픽업 시간', /오전 10시/],
          ...(rate !== vehicle ? [['작업 보류', /작업 미정/]] : []),
        ],
        absent: [
          ['동승 자동 거절', /따로 이동/],
          ...(rate === vehicle ? [['차량만인데 작업 선택', /작업 미정|분해 요청|설치 요청/]] : []),
        ],
      });
    },
  })),
];

module.exports = { extendedTasks };
