import {quoteConditions} from './preview.mjs';
import {deferredScope, hasStorage} from './service-scope.mjs';
import {applyRateScope, chooseScope, householdScopes, vanScopes} from './selection.mjs';
import { names, unknown } from "./conditions.mjs";
import { carryAtStop } from './carry.mjs';
import { helperAnswer, sizes, truck, serviceLabel, homeCarry, customerHelpers, vehicleOnly, selectService } from "./plan.mjs";
import { tariff, extraMover, goods, rates, kitchenPackingFee, isKnownService, quoteVersion, band, dayRate, distanceCharge } from "./tariff.mjs";
import { effectiveDistance, distanceBasis, regionalEstimate } from "./distance.mjs";
import { itemCatalog } from "./inventory.mjs";
import { itemWork } from "./item-work.mjs";
import { storageIncludesPacking } from "./packing.mjs";

// The catalog determines whether a base price covers handling. Volume
// can still affect the choice of truck for items with a separate fee.
export function needsHandlingQuote(item) {
  return !Object.hasOwn(goods, item.name) || Boolean(itemCatalog.selected(item)?.requiresSeparateQuote);
}

export function handlingFee(item) {
  return needsHandlingQuote(item) ? 0 : goods[item.name][1] * item.count;
}

export function movingHelpCost(data) {
  const answers = names.map((_, i) => helperAnswer(data, i));
  if (answers.includes('없음')) return {
    ...extraMover,
    label: '추가 1명 포함'
  };
  if (answers.every(answer => answer === '있음')) return {
    low: 0,
    high: 0,
    label: '함께 운반 기준'
  };
  return {
    low: 0,
    high: extraMover.high,
    label: '추가 0~1명 기준'
  };
}

export function loadInfo(x) {
  const items = x.inventory || [];
  const boxes = x.looseItemStatus === '있어요' ? x.looseBoxCount || 0 : 0;
  const units = items.reduce((n, v) => n + (goods[v.name]?.[0] || 0) * v.count, boxes * goods.상자[0]);
  const size = sizes.indexOf(x.size) + 1;
  const tier = Math.max(size, units > 23 ? 4 : units > 12 ? 3 : units > 5 ? 2 : units > 2 ? 1 : 0);
  return {
    tier,
    known: !!size || x.size === truck || units > 0,
    units,
    vehicle: ['소형 1톤', '1~2.5톤', '2.5~5톤', '5~7.5톤', '7.5톤 이상'][tier]
  };
}
// Only the difference from transport-only pricing is added to the storage base.
export function storagePackingCost(data, load) {
  const difference = tier => rates[data.storagePacking][tier] - rates.일반이사[tier];
  const full = data.storagePacking === '포장이사';
  const kitchen = full && data.storageKitchen !== '필요 없어요';
  const included = kitchen && data.storageKitchen === '필요해요';
  return {
    low: difference(load.tier) + (included ? kitchenPackingFee.low : 0),
    high: Math.ceil(difference(load.known ? load.tier : 4) * (1 + tariff.baseMarginPercent / 100)) + (kitchen ? kitchenPackingFee.high : 0),
    label: data.storagePacking + ' 작업비' + (full ? ' · 새집 정리 포함' : ' · 정리는 직접') + (included ? ' · 주방 짐과 옷 포함' : kitchen ? ' · 주방 짐과 옷 선택에 따른 범위' : '')
  };
}

export function priceEstimate(input) {
  const x = quoteConditions(input);
  const distance = effectiveDistance(x);
  const basis = distanceBasis(distance) + (distance ? ' 반영' : '');
  const load = loadInfo(x);
  if (!isKnownService(x.type)) {
    const choices = deferredScope(x)
      ? (x.size === truck ? vanScopes : householdScopes)
      : Object.keys(rates).map(type => ({ type }));
    const quoted = choices.map(choice => {
      const candidate = structuredClone(x);
      applyRateScope(candidate, choice);
      return { candidate, quote: priceEstimate(candidate) };
    });
    // A fee belongs to the comparison as a whole only if every option omits it.
    // For example, moving upstairs is not a condition of a vehicle-only trip.
    const common = field => quoted[0].quote[field].filter(value =>
      quoted.every(({ quote }) => quote[field].includes(value)));
    const pendingCosts = common('pendingCosts');
    const options = choices.map(({type, help, staff}, index) => {
      const { candidate, quote } = quoted[index];
      const label = help === '없음' ? '집 안까지 맡기기' :
        help === '있음' ? '기사님과 함께' : serviceLabel(candidate);
      return {
        type, label,
        ...(help && { help }),
        ...(staff && { staff }),
        ...(quote.pendingCosts.includes('운반') && !pendingCosts.includes('운반') && { carryExtra: true }),
        low: quote.low,
        high: quote.high,
        storageExtra: type === '보관이사' && quote.pendingCosts.includes('보관료')
      };
    });
    return {
      version: quoteVersion,
      distanceBasis: basis,
      rangeOnly: true,
      options,
      low: Math.min(...options.map(v => v.low)),
      high: Math.max(...options.map(v => v.high)),
      lines: [],
      missing: common('missing'),
      pendingCosts,
      vehicle: load.known ? load.vehicle : '미정'
    };
  }
  const lines = [],
    missing = [];
  const pendingCosts = new Set();
  function pendingCost(category, detail) {
    pendingCosts.add(category);
    missing.push(detail);
  }
  // The label is for people. Consumers identify a charge by kind and stop
  // even when the wording or the order of rows changes.
  function add(kind, { label, low, high = low, summary = label, stop }) {
    lines.push({ kind, ...(stop != null && { stop }), label, low, high, summary });
  }
  const base = rates[x.type][load.tier];
  const baseLabel = hasStorage(x)
    ? '보관소까지, 다시 새집까지 두 번 운송'
    : (x.size === truck ? serviceLabel(x) : x.type) + ' 기본 운송';
  add('base', {
    label: baseLabel + ' · ' + (load.known ? load.vehicle : '최소~최대 규모'),
    low: base,
    high: Math.ceil((load.known ? base : rates[x.type][4]) * (1 + tariff.baseMarginPercent / 100)),
  });
  if (homeCarry(x)) {
    const labor = movingHelpCost(x);
    if (labor.high) add('labor', { ...labor, label: '운반 인력 · ' + labor.label, summary: '운반 인력' });
    pendingCost('인력', '예상보다 더 필요한 인원의 작업비는 별도예요.');
  } else if (names.some((_, i) => customerHelpers(x, i))) pendingCost('인력', '운반 도움에 따른 작업 인원과 비용');
  if (x.size === unknown && x.inventory?.length) pendingCost('전체 짐', '등록한 짐만 반영했어요. 빠진 짐이 있으면 차량 크기와 금액이 달라져요.');
  if (!load.known) pendingCost('규모', '집 크기 또는 짐 규모');
  const boxesOnly = x.largeItemStatus === '목록이 전부예요' && x.looseItemStatus === '있어요' && x.looseBoxCount > 0;
  if (!x.inventory?.length) {
    if (!boxesOnly) pendingCost('짐', '짐의 실제 양과 크기');
  } else {
    const fee = x.inventory.reduce((sum, item) => sum + handlingFee(item), 0);
    if (fee) add('handling', {
      label: '큰 짐 취급 · 확인한 목록 기준', low: fee,
      high: Math.ceil(fee * (1 + tariff.handlingMarginPercent / 100)), summary: '큰 짐',
    });
    if (x.inventory.some(needsHandlingQuote)) pendingCost('별도 견적', '단가가 없거나 별도 견적이 필요한 짐은 상담 후 금액을 확인해요.');
    const work = itemWork.feeNotice(x.inventory);
    if (work) pendingCost('분해·설치', work);
    if (x.inventory.some(v => v.name === '기타')) pendingCost('기타 짐', '기타 품목의 크기와 종류');
  }
  if (x.cargo || x.requestNote || x.requests?.length) pendingCost('추가 요청', '자유 입력과 추가 요청의 별도 비용');
  if (x.type === '포장이사') {
    if (x.staff === '필요해요') add('kitchen', { label: '주방 짐·옷 전담 포장', ...kitchenPackingFee, summary: '전담 포장' });else if (x.staff !== '필요 없어요') pendingCost('포장', '주방 짐·옷 포장비 제외 · 맡기면 +' + band(kitchenPackingFee));
  }
  if (hasStorage(x)) {
    if (storageIncludesPacking(x)) {
      const packing = storagePackingCost(x, load);
      add('packing', { ...packing, summary: '포장비' });
    } else if (x.storagePacking !== '일반이사' && !vehicleOnly(x)) pendingCost('포장', '포장비 제외 · 맡길 범위와 비용은 상담 때 확인해요.');
    const fee = storageFee(x);
    if (fee) add('storage', { ...fee, summary: '보관료' });else pendingCost('보관료', '확정된 보관 일수');
  }
  const day = dayRate(x.date);
  if (x.date) add('schedule', { label: day.label + ' 일정 가산', low: day.amount, summary: '일정 할증' });else pendingCost('날짜', '이사 날짜' + (x.period ? ' (' + x.period + ')' : ''));
  if (distance) {
    if (regionalEstimate(distance)) pendingCost('실제 경로', '지역 대표 지점 기준이에요. 실제 주소와 운행 경로에 따라 달라져요.');
    const charge = distanceCharge(distance.km);
    add('distance', { label: basis, low: charge, summary: '거리 비용' });
  } else pendingCost('거리', tariff.distance.includedKm + 'km 초과 이동 거리');
  const pendingCarryStops = [];
  if (!vehicleOnly(x)) {
    for (const [stop, place] of names.entries()) {
      const { charge, pending } = carryAtStop(x, { stop, place });
      if (charge) add('carry', { ...charge, stop });
      if (pending) {
        pendingCarryStops.push(stop);
        pendingCost('운반', pending);
      }
    }
  }
  return {
    version: quoteVersion,
    distanceBasis: basis,
    lines,
    missing,
    pendingCosts: [...pendingCosts],
    ...(pendingCarryStops.length && { pendingCarryStops }),
    vehicle: load.known ? load.vehicle : '미정',
    low: lines.reduce((v, l) => v + l.low, 0),
    high: lines.reduce((v, l) => v + l.high, 0)
  };
}

export function serviceOption(x, type) {
  const candidate = structuredClone(x);
  chooseScope(candidate, type);
  return priceEstimate(candidate);
}
// Exact dates override a rough duration. Never infer a duration from an unrelated number.
export function storageFee(x) {
  if (!hasStorage(x)) return null;
  let nights,
    rough = false,
    month = false;
  if (x.date && x.pickupDate) {
    nights = (Date.parse(x.pickupDate) - Date.parse(x.date)) / 86400000;
    if (!Number.isInteger(nights) || nights < 0) return null;
  } else {
    const raw = (x.storagePeriod || '').trim().replace(/^(약|대략)\s*/, '').replace(/\s*(정도|예정|가량)$/, '').replace(/^한\s*달$/, '1개월');
    const match = raw.match(/^(\d{1,4})\s*(박|일|주(?:일|간)?|개월|달)$/);
    if (!match || !Number(match[1])) return null;
    month = ['개월', '달'].includes(match[2]);
    nights = Number(match[1]) * (month ? tariff.storage.monthNights : match[2].startsWith('주') ? 7 : 1);
    rough = true;
  }
  return {
    label: '보관 ' + nights + '박' + (rough ? ' 예상' : ''),
    low: nights * tariff.storage.nightly.low,
    high: nights * tariff.storage.nightly.high,
    rough,
    month
  };
}
