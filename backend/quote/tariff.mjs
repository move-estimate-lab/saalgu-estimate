

// All rates are fictional, in KRW 10,000. No demand, inventory or market feed.
export const rates = {
  포장이사: [35, 52, 90, 135, 190],
  반포장이사: [25, 40, 70, 105, 155],
  일반이사: [17, 27, 48, 75, 110],
  '단순 운송': [6, 10, 16, 24, 36],
  보관이사: [43, 68, 112, 168, 230]
};

export const goods = {
  상자: [0.1, 0],
  의자: [0.4, 0],
  책상: [1, 1],
  식탁: [1.5, 2],
  소파: [2, 3],
  침대: [2.5, 4],
  냉장고: [1.6, 4],
  세탁기: [1, 3],
  TV: [0.5, 2],
  전자레인지: [0.2, 0],
  오븐: [0.6, 1],
  화분: [0.2, 0],
  여행가방: [0.25, 0],
  책장: [1.2, 2],
  피아노: [2, 12],
  기타: [0.5, 0]
};

export const kitchenPackingFee = {
  low: 12,
  high: 18
};

// The pricing engine and the browser's explanation of that engine read the
// same terms. Percentages and currency amounts (만원) are separate units.
export const tariff = Object.freeze({
  baseMarginPercent: 24,
  handlingMarginPercent: 50,
  distance: Object.freeze({ includedKm: 10, stepKm: 10, amount: 2 }),
  date: Object.freeze({ weekend: 8, lateMonthDay: 26, lateMonth: 5 }),
  storage: Object.freeze({ nightly: Object.freeze({ low: 2, high: 3 }), monthNights: 30 }),
  stairs: Object.freeze({ low: 2, high: 3 }),
  equipment: Object.freeze({
    base: Object.freeze({ 사다리차: 12, 스카이차: 20 }),
    includedFloors: 5, perFloor: 1, margin: 6,
  }),
});

export const quoteVersion = '연습 단가 1.2';
// One additional worker travels with the vehicle. Never charge twice for the two stops.
export const extraMover = {
  low: 8,
  high: 12
};

export const isKnownService = t => Object.hasOwn(rates, t);

export const money = n => Number(n).toLocaleString('ko-KR') + '만 원';

export const band = q => q.rangeOnly ? '방식 선택 후 계산' : q.low === q.high ? money(q.low) : q.low.toLocaleString('ko-KR') + '~' + money(q.high);

export function dayRate(day) {
  if (!day) return {
    label: '날짜 미정',
    amount: 0
  };
  const dt = new Date(day + 'T12:00:00Z'),
    weekend = [0, 6].includes(dt.getUTCDay()),
    end = dt.getUTCDate() >= tariff.date.lateMonthDay;
  return {
    label: [weekend ? '주말' : '평일', end ? tariff.date.lateMonthDay + '일 이후' : ''].filter(Boolean).join(' · '),
    amount: (weekend ? tariff.date.weekend : 0) + (end ? tariff.date.lateMonth : 0)
  };
}

export function distanceCharge(km) {
  const { includedKm, stepKm, amount } = tariff.distance;
  return Math.ceil(Math.max(0, km - includedKm) / stepKm) * amount;
}
