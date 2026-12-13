import { band, money, tariff } from '@move-estimate-lab/quote-domain';

// These captions explain the active rules. Never use the captions to
// reconstruct a stored quote or calculate a new amount.
const limit = tariff.distance.includedKm + 'km';
const step = tariff.distance.stepKm + 'km마다 ' + money(tariff.distance.amount);
const nightly = '1박 ' + band(tariff.storage.nightly);

const equipment = Object.entries(tariff.equipment.base)
  .map(([method, base]) => method + ' ' + money(base) + '부터')
  .join(' · ');

export const tariffText = {
  carry: ['계단 한 층당 ' + band(tariff.stairs), equipment].filter(Boolean).join(' · '),
  distance: {
    limit,
    step,
    included: limit + ' 이내 기준',
    excluded: limit + ' 초과 비용 별도',
    rule: limit + ' 이내 추가금 없음 · 초과 ' + step,
  },
  storage: {
    nightly,
    extra: '보관료 별도 · ' + nightly,
    month: '한 달은 ' + tariff.storage.monthNights + '박',
  },
};
