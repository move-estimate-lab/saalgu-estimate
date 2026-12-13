import { stopPrompts } from '../../address/model/stop-prompts';
import type {
  EstimateReviewSubject,
  ItemReviewSubject,
  StopReviewSubject,
} from '@move-estimate-lab/quote-domain/intake';
import { looseFollowUp } from '../../inventory/model/loose-items';
import { isHouseholdPacking } from '../../inventory/model/packing-check';
import { pendingWorkLabel, requestedWorkCheck, separateCargoRows } from '../../inventory/model/summary';
import { missingSpecification } from '../../inventory/model/missing-specification';
import { kitchenPacking } from '../../plan/model/kitchen-packing';
import { deferredScope, hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { stopNumbers, type StopNumber } from '@move-estimate-lab/quote-domain/estimate-record';
import {
  customerHelpers,
  floorUnknown,
  floorValid,
  homeCarry,
  carryAtStop,
  floorLevel,
  names,
  noBulkyItems,
  recordedDistance,
  regionalEstimate,
  unknown,
  truck,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../model/form';
import { missingDateStatus, needsPickupTime, pickupDateStatus } from '../../schedule/model/dates';
import { hasTransportMethod, originDeferred } from '../../address/model/place';
import { unansweredWork, needsInstallationCheck } from '../../inventory/model/handling';

const statuses = ['미입력', '미정', '확인 필요'] as const;
type Status = (typeof statuses)[number];
export type EstimateCheck = { status: Status; label: string } & (
  | { code: EstimateReviewSubject; stop?: never; itemIndex?: never }
  | { code: StopReviewSubject; stop: StopNumber; itemIndex?: never }
  | { code: ItemReviewSubject; itemIndex: number; stop?: never; previousIndex?: number }
);

function stopChecks(data: EstimateForm, stop: StopNumber, rows: EstimateCheck[]) {
  const add = (code: StopReviewSubject, status: Status, detail: string) =>
    rows.push({ code, stop, status, label: names[stop] + ' ' + detail });
  for (const check of stopPrompts.review.checks(data, stop)) add(check.code, check.status, check.detail);
  const deferred = stop ? data.pending : originDeferred(data);
  if (deferred || !data[`a${stop}`]) {
    add('address', deferred ? '미정' : '미입력', vehicleOnly(data) ? '주소와 차량 인계 위치' : '주소와 건물 조건');
    return;
  }
  const site = data[`site${stop}`];
  const regional = data[`region${stop}`];
  const vehicle = vehicleOnly(data);
  if (regional) add('street', '미정', '상세 주소');
  if (!vehicle && site?.multi && !data[`block${stop}`])
    add('block', data[`blockUnknown${stop}`] ? '미정' : '확인 필요', '건물 동');
  if (!regional && !data[`verified${stop}`]) {
    if (site?.source === 'public-directory') add('directoryAddress', '확인 필요', '공동주택 주소 확인');
    else if (site?.source === 'civic') add('directoryAddress', '확인 필요', '청사 주소 확인');
    else add('manualAddress', '확인 필요', '직접 입력 주소 확인');
  }
  if (vehicle) {
    if (!data[`handoff${stop}`]?.trim()) add('handoff', '미입력', '차량 인계 위치');
    return;
  }
  const floor = data[`f${stop}`];
  const method = data[`way${stop}`];
  if (!floorValid(floor))
    add('floor', data[`skip${stop}`] || floorUnknown(floor) ? '미정' : floor ? '확인 필요' : '미입력', '층수');
  if (!hasTransportMethod(data, stop)) add('transport', method ? '미정' : '미입력', '운반 방법');
  const { reason } = carryAtStop(data, { stop });
  if (reason === 'stairs-access') add('stairs', '확인 필요', floorLevel.label(floor) + ' 계단 구간과 추가 비용');
  if (reason === 'equipment-access')
    add('equipmentAccess', '확인 필요', floorLevel.label(floor) + ' 장비 추가 비용');
  const check = data[`check${stop}`];
  if (check) add('building', '확인 필요', '운반 조건과 메모 (' + check + ')');
}

function inventoryChecks(data: EstimateForm, rows: EstimateCheck[]) {
  const inventory = data.inventory ?? [];
  const unanswered = unansweredWork(data);
  if (!vehicleOnly(data)) {
    for (const [itemIndex, item] of inventory.entries()) {
      const label = pendingWorkLabel(item);
      if (label) rows.push({ code: 'work', status: '미정', label, itemIndex });
    }
    const missingWork = new Set(unanswered);
    for (const [itemIndex, item] of inventory.entries()) {
      if (missingWork.has(item))
        rows.push({ code: 'workNeeded', status: '확인 필요', label: item.name + ' 작업 필요 여부', itemIndex });
    }
  }
  const previousOrder = new Map<string, number>();
  for (const { itemIndex, label } of separateCargoRows(data)) {
    if (!previousOrder.has(label)) previousOrder.set(label, previousOrder.size);
    rows.push({
      code: 'handling',
      status: '확인 필요',
      label: label + ' 별도 견적',
      itemIndex,
      previousIndex: previousOrder.get(label),
    });
  }
  const requested = requestedWorkCheck(inventory);
  if (requested) rows.push({ code: 'workCost', status: '확인 필요', label: requested });
  else if (needsInstallationCheck(data) && !unanswered.length)
    rows.push({ code: 'installation', status: '확인 필요', label: '가전 분리·설치 필요 여부와 비용' });
  if (!homeCarry(data) && stopNumbers.some((i) => customerHelpers(data, i)))
    rows.push({ code: 'helpCost', status: '확인 필요', label: '운반 도움에 따른 작업 인원과 비용' });
  const packing = isHouseholdPacking(data);
  if (packing) {
    if (data.largeItemStatus === '나중에 확인')
      rows.push({ code: 'largeItems', status: '미정', label: '추가로 옮길 큰 짐' });
    const loose = looseFollowUp(data);
    if (loose) rows.push({ ...loose, status: data.looseItemStatus === '나중에 확인' ? '미정' : '확인 필요' });
  }
  if (data.size === truck && data.rideDeferred)
    rows.push({ code: 'ride', status: '미정', label: '트럭 동승 여부' });
  else if (data.size === truck && data.rideRequested)
    rows.push({ code: 'rideAvailability', status: '확인 필요', label: '트럭 동승 가능 여부' });
  const partlyAnswered = packing && (data.looseItemStatus || data.largeItemStatus);
  if (inventory.length) {
    if (packing && !data.looseItemStatus) rows.push({ code: 'looseItems', status: '미입력', label: '잔짐 유무' });
    for (const [itemIndex, item] of inventory.entries()) {
      const label = missingSpecification(item);
      if (label) rows.push({ code: 'spec', status: '확인 필요', label, itemIndex });
    }
  } else if (!data.cargo) {
    if (partlyAnswered) {
      if (!data.largeItemStatus) rows.push({ code: 'largeItems', status: '미입력', label: '큰 짐 유무' });
      if (!data.looseItemStatus) rows.push({ code: 'looseItems', status: '미입력', label: '잔짐 유무' });
    } else if (!noBulkyItems(data)) {
      rows.push({
        code: 'inventory',
        status: data.inventoryDeferred ? '미정' : '미입력',
        label: '짐의 종류와 양',
      });
    }
  }
}

// Determine the outstanding facts once. The customer, staff and handoff projections
// can present them differently without reverse-engineering a translated label.
export function estimateChecks(data: EstimateForm, { requestsShown = false } = {}) {
  const rows: EstimateCheck[] = [];
  const add = (code: EstimateReviewSubject, status: Status, label: string) => rows.push({ code, status, label });
  if (!data.size || data.size === unknown) add('size', data.size ? '미정' : '미입력', '평수');
  if (!data.type || deferredScope(data))
    add('scope', data.type ? '미정' : '미입력', data.size === truck ? '용달 운반 범위' : '이사 방식');
  if (!data.date) add('date', missingDateStatus(data), hasStorage(data) ? '짐을 맡기는 날' : '이사 날짜');
  for (const stop of stopNumbers) stopChecks(data, stop, rows);
  const kitchen = kitchenPacking.read(data);
  if (kitchenPacking.applies(data) && (!kitchen || kitchen === '상담 후 결정'))
    add('kitchen', kitchen ? '미정' : '미입력', '주방 짐·옷 포장');
  if (hasStorage(data)) {
    if (!data.storagePacking || data.storagePacking === '미정')
      add('storageScope', data.storagePacking ? '미정' : '미입력', '희망 포장 범위');
    else add('packingCost', '확인 필요', '선택한 포장 범위의 작업 내용과 비용');
    if (!data.pickupDate) add('deliveryDate', pickupDateStatus(data), '짐 받는 날');
  }
  if (needsPickupTime(data))
    add(
      'dispatch',
      '확인 필요',
      data.pickupTime ? '당일 배차 가능 여부 · 희망 ' + data.pickupTime : '당일 희망 시간과 배차 가능 여부',
    );
  if (homeCarry(data)) add('labor', '확인 필요', '운반 인원과 추가 비용');
  inventoryChecks(data, rows);
  if (data.a0 && data.a1 && (!recordedDistance(data) || regionalEstimate(data.distance)))
    add('distance', '확인 필요', '실제 이동 경로와 거리 비용');
  if (data.legacyStorage && !hasStorage(data)) add('legacyStorage', '확인 필요', '이전 보관 요청 여부');
  if (!requestsShown && (data.requests?.length || data.requestNote))
    add('requests', '확인 필요', '이사 전체 요청사항');
  return distinguishItems(rows);
}

// Two different rows can have the same missing specification. Keep both
// edit targets and do not copy one legacy confirmation onto both rows.
function distinguishItems(rows: EstimateCheck[]) {
  const count = new Map<string, number>();
  for (const row of rows) {
    if (row.itemIndex !== undefined) count.set(row.label, (count.get(row.label) ?? 0) + 1);
  }
  for (const row of rows) {
    if (row.itemIndex !== undefined && count.get(row.label)! > 1) {
      row.label += ' · 짐 목록 ' + (row.itemIndex + 1) + '번';
      if ('previousIndex' in row) delete row.previousIndex;
    }
  }
  return rows;
}

export function groupChecks(rows: EstimateCheck[]) {
  const result: Partial<Record<Status, string[]>> = {};
  for (const status of statuses) {
    const labels = new Set(rows.filter((row) => row.status === status).map((row) => row.label));
    if (labels.size) result[status] = [...labels];
  }
  return result;
}

export function issues(data: EstimateForm, options?: { requestsShown?: boolean }) {
  return groupChecks(estimateChecks(data, options));
}
