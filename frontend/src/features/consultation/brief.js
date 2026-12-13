import { stopChoiceLines } from '../../entities/estimate/adapter/stops';
import { tariffText } from '../../entities/quote/model/tariff-text';
import { chargeFor } from '../../entities/quote/model/charges';
import { transportAnswer } from '../../entities/address/model/lift-access';
import {
  band,
  customerHelpers,
  effectiveDistance,
  names,
  recordedDistance,
  regionalEstimate,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import { address, addressParts, locationParts, originDeferred } from '../../entities/address/model/place';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { needsPickupTime } from '../../entities/schedule/model/dates';
import { helperSummary, planDetails } from '../../entities/plan/model/display';
import { inventoryLines } from '../../entities/inventory/model/summary';
function addressSource(data, index) {
  if (!data['a' + index]) return '';
  if (data['site' + index]?.id === 'demo') return '살구아파트';
  if (['civic', 'public-directory'].includes(data['site' + index]?.source)) return '주소 확인 필요';
  if (data['verified' + index]) return '주소 검색 결과 선택';
  return data['region' + index] || (index && data.pending)
    ? '지역만 입력'
    : '직접 입력 · 주소 확인 필요';
}
function consultationPlace(data, index) {
  const street = !index && originDeferred(data) ? '주소 미정' : address(data, index);
  const lines = [street, addressSource(data, index)];
  const method = transportAnswer(data, index);
  if (method && !vehicleOnly(data) && !(index && data.pending)) lines.push('희망 운반 · ' + method);
  lines.push(...stopChoiceLines(data, index), helperSummary(data, index), data['n' + index]);
  return lines.filter(Boolean);
}
function consultationBrief(data) {
  const rows = [];
  const add = (label, text, conditions = [], kind = 'answer') => {
    if (text)
      rows.push({
        label,
        text,
        conditions,
        kind,
      });
  };
  const plan = planDetails(data).filter(
    (line) =>
      !line.endsWith('미입력') && !(needsPickupTime(data) && line.startsWith('희망 픽업 · ')),
  );
  if (needsPickupTime(data)) plan.push(hasStorage(data) ? '당일 배차 확인' : '당일 배차 확인 · ' + (data.pickupTime || '시간 미정'));
  add('일정·방식', plan.join(' · '));
  names.forEach((name, i) => {
    if (!data['a' + i] && !customerHelpers(data, i) && !(i ? data.pending : originDeferred(data)))
      return;
    const method = transportAnswer(data, i);
    const meeting = vehicleOnly(data) && !(i && data.pending) && data['handoff' + i];
    const place = meeting
      ? [...locationParts(data, i), data['detail' + i], '차량 인계 ' + meeting]
      : addressParts(data, i);
    if (method && !vehicleOnly(data) && !(i && data.pending))
      place.push(method);
    place.push(...stopChoiceLines(data, i), addressSource(data, i), helperSummary(data, i));
    add(name, place.filter(Boolean).join(' · '));
  });
  add('등록한 짐', inventoryLines(data).join(' · '));
  if (data.quote) {
    const distance = recordedDistance(data);
    const scope =
      data.quote.distanceBasis ||
      (distance
        ? distance.km + 'km 반영'
        : data.quote.pendingCosts?.includes('거리') || data.quote.rangeOnly
          ? tariffText.distance.limit + ' 초과 비용 제외'
          : '거리 내역 확인');
    const amount = data.quote.rangeOnly ? '방식별 비교' : band(data.quote);
    const labor = chargeFor(data.quote, 'labor');
    add('저장 당시 예상 비용', amount, [], 'estimate');
    add(
      '계산 기준',
      scope + (labor ? ' · ' + labor.label + ' (' + band(labor) + ')' : ''),
      [],
      'estimate',
    );
  }
  return rows;
}
function estimateAssumptions(data) {
  if (!data.quote) return [];
  const notes = [];
  if (data.quote.pendingCosts?.includes('거리') || (!effectiveDistance(data) && data.quote.rangeOnly))
    notes.push('거리 미확정 · ' + tariffText.distance.included + '으로 표시했어요. 실제 이동 거리를 확인해 주세요.');
  else if (regionalEstimate(effectiveDistance(data)))
    notes.push('지역 대표 지점으로 계산한 거리예요. 실제 운행 거리와 다를 수 있어요.');
  if (data.quote.vehicle && data.quote.vehicle !== '미정')
    notes.push('예상 차량 ' + data.quote.vehicle + ' · 짐 규모로 계산한 값이에요.');
  if (chargeFor(data.quote, 'labor'))
    notes.push('추가 인원은 운반 도움 응답으로 계산했어요. 배정은 확정되지 않았어요.');
  return notes;
}
function consultationMemos(data) {
  return [
    ['짐', data.cargo],
    ...names.map((name, i) => [name, data['n' + i]]),
    ...[...(data.requests || []), data.requestNote].map((text) => ['요청', text]),
  ].filter(([, text]) => text);
}
function consultationGroups(questions, hasNotes) {
  const titles = {
    미입력: hasNotes ? '입력란이 비어 있는 항목' : '아직 답이 없는 항목',
    미정: '미정으로 남은 항목',
    '확인 필요': '추가 확인이 필요한 조건',
  };
  return Object.entries(questions).map(([key, items]) => ({
    title: titles[key] || key,
    items,
  }));
}

export {
  consultationBrief,
  consultationGroups,
  consultationMemos,
  consultationPlace,
  estimateAssumptions,
};
