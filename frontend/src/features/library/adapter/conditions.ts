import { stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { transportAnswer } from '../../../entities/address/model/lift-access';
import { locationName, liftText } from '../../../entities/address/model/place';
import { inventoryBasis } from '../../../entities/inventory/model/summary';
import { libraryResumeLabel } from '../services/comparison';
import {
  customerHelpers,
  distanceBasis,
  effectiveDistance,
  serviceLabel,
  unknown,
} from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { packingAnswerValues } from '../../../entities/inventory/model/packing-check';
import { pendingCostLabels } from '../../../entities/quote/model/pending-cost';
import { cargoItems } from '../../../entities/inventory/model/document';
import { storageDay } from '../../../entities/schedule/model/requested-time';
import { dateLabel, pickupDateLabel } from '../../../entities/schedule/model/date-label';
import { missingDateStatus } from '../../../entities/schedule/model/dates';
import { tripRequestLines } from '../../../entities/plan/model/van-trip';
import { liftRestrictionLabel } from '../../../entities/address/model/lift-access';
import { reviewStops } from '../../../entities/estimate/adapter/stops';
import { storageSummary } from '../../../entities/schedule/services/storage';

// Keep building and transport facts separate. Changing stairs to a ladder does not
// change the address and should not repeat an entire street twice on a phone.
function routeFacts(data: EstimateForm) {
  const facts: Record<string, string> = {};
  const { stops } = reviewStops(data, { showCostNotes: false });
  for (const stop of stops) {
    const { label, index, address, meeting, transport, floor } = stop;
    facts[label] = [...address, meeting?.unit].filter(Boolean).join(' · ');
    if (meeting?.place) facts[label + ' 만날 곳'] = meeting.place;
    if (floor) facts[label + ' 층수'] = floor;
    if (transport) facts[label + ' 운반'] = transport.value;
    for (const fact of stop.facts ?? []) if (fact.prompt) facts[label + ' ' + fact.label] = fact.value;
    const restriction = liftRestrictionLabel(data, index);
    if (restriction) facts[label + ' 엘리베이터'] = restriction;
    const help = customerHelpers(data, index);
    if (help) facts[label + ' 도움'] = help;
    const note = data[`n${index}`];
    if (note) facts[label + ' 메모'] = note;
  }
  return facts;
}

export function libraryConditions(data: EstimateForm, price: Preview) {
  const distance = effectiveDistance(data);
  const packing = packingAnswerValues(data);
  return {
    평수: data.size === unknown ? '미정' : data.size,
    서비스: serviceLabel(data),
    '픽업·동승': tripRequestLines(data).join('\n'),
    날짜: storageDay(
      data,
      'pickupTime',
      data.date ? dateLabel(data.date) : data.period || missingDateStatus(data),
    ),
    '받는 날': storageDay(data, 'deliveryTime', pickupDateLabel(data)),
    보관: storageSummary(data),
    '희망 포장': hasStorage(data) ? data.storagePacking || '미입력' : '',
    '주방·옷 포장': data.type === '포장이사' ? data.staff || '미입력' : '',
    거리: price.distanceBasis || (distance ? distanceBasis(distance) : '미정'),
    ...routeFacts(data),
    짐: !data.inventory?.length && data.inventoryDeferred ? '미정' : '',
    '큰 짐': packing.large,
    잔짐: packing.loose,
    '짐 메모': data.cargo,
    요청: [...(data.requests || []), data.requestNote].filter(Boolean).join(' · '),
    차량: price.vehicle,
  };
}

export function savedEstimateDetails(data: EstimateForm, price: Preview) {
  const facts = {
    ...libraryConditions(data, price),
    미반영: pendingCostLabels(price, data.inventory).join(' · '),
  };
  return {
    label: libraryResumeLabel(data),
    basis: data.size === unknown && data.inventory?.length ? inventoryBasis(data) + ' 기준' : '',
    route:
      data.a0 || data.a1
        ? stopNumbers.map((index) =>
            [locationName(data, index) || '미정', transportAnswer(data, index) || liftText(data, index)]
              .filter(Boolean)
              .join(' · '),
          )
        : [],
    facts: Object.entries(facts).filter(([, value]) => value),
    cargo: cargoItems(data),
  };
}
