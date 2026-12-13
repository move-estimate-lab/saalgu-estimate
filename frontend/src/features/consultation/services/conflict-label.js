import { consultationFields } from '../consultation-draft';
import { itemLine } from '../../../entities/inventory/model/summary';
import { serviceLabel } from '@move-estimate-lab/quote-domain';
import { planTime, placeLine } from '../../../entities/estimate/model/summary';
import { helperSummary } from '../../../entities/plan/model/display';
import { authText } from '../../../entities/contact/model/verification';
import { consentItems } from '../../../entities/contact/model/consents';

function consultationValue(index, data) {
  const key = consultationFields[index][1][0];
  if (key === 'inventory') return itemLine(data);
  if (key === 'type')
    return [serviceLabel(data), data.staff, data.storagePacking, data.pickupDate, data.deliveryTime, data.storagePeriod]
      .filter(Boolean)
      .join(' · ');
  if (key === 'date') return planTime(data);
  if (key === 'a0' || key === 'a1') {
    const i = Number(key[1]);
    return [
      placeLine(data, i),
      data['handoff' + i],
      helperSummary(data, i),
      i && data.pending && '도착지 미정',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  if (key === 'phone') return [data.phone, authText(data)].filter(Boolean).join(' · ');
  if (key === 'consents')
    return (
      consentItems
        .filter(([k]) => data.consents?.[k] === true)
        .map(([, label]) => label)
        .join(', ') || '동의 없음'
    );
  return String(data[key] || '');
}


export function callbackConflicts(session, current) {
  return session.conflicts.map(index => ({
    index,
    label: consultationFields[index][0],
    choices: [
      { key: 'saved', label: '상담 초안', value: consultationValue(index, session.data) || '미입력' },
      { key: 'current', label: '현재 견적', value: consultationValue(index, current) || '미입력' },
    ],
  }));
}
