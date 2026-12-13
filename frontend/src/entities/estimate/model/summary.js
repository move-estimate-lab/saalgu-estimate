import { transportAnswer } from '../../address/model/lift-access';
import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { tripRequestLines } from '../../plan/model/van-trip';
import { streetParts, address, locationParts } from '../../address/model/place';
import { dateLabel } from '../../plan/model/display';
import { missingDateStatus } from '../../schedule/model/dates';

function placeLine(data, i) {
  if ((data.pending && i === 1) || vehicleOnly(data)) return address(data, i);
  const method = transportAnswer(data, i);
  return [address(data, i), method, data['n' + i]]
    .filter(Boolean)
    .join(' · ');
}

function meetingLabel(data, i) {
  const place = data['handoff' + i]?.trim();
  const unit = data['detail' + i];
  if (!place && !unit) return '만날 곳·상세 주소 추가';
  return [unit, place || '만날 곳 추가'].filter(Boolean).join(' · ');
}

function reviewAddressLines(data, index) {
  const street = streetParts(data, index);
  const block = data['blockUnknown' + index] ? '동 미정' : data['block' + index];
  const detail = [block, data['detail' + index]].filter(Boolean).join(' ');
  return [...street, detail].filter(Boolean);
}

// A van date can advance before the optional trip requests have been read.
export function reviewTripNotes(data, { editable = false } = {}) {
  const lines = tripRequestLines(data);
  if (editable && !hasStorage(data) && data.size === truck && !lines.length) return '픽업·동승 입력';
  return lines.join('\n');
}

function planTime(data) {
  return data.date
    ? dateLabel(data.date)
    : data.period
      ? '희망 시기 · ' + data.period
      : missingDateStatus(data);
}

export { placeLine, meetingLabel, planTime, reviewAddressLines };
