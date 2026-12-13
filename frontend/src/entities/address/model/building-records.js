import { buildingAccess } from '@move-estimate-lab/quote-domain/estimate-record';
import { norm, vehicleOnly } from '@move-estimate-lab/quote-domain';

const sample = '살구아파트 101동';

const complexName = '살구아파트';

const buildingRecords = new Map([
  [
    'demo:101동',
    {
      lift: '있어요',
      use: '가능해요',
      asOf: '2026년 10월',
      note: '지난번에는 지상 하역장을 이용했어요. 차량 진입과 엘리베이터 예약은 관리실에 확인해 주세요.',
    },
  ],
]);

function recordKey(data, index) {
  if (data['verified' + index] && data['a' + index] === sample) return 'demo:101동';
  const site = data['site' + index];
  return site?.id && data['block' + index] ? site.id + ':' + norm(data['block' + index]) : '';
}

function hasHistory(data, index) {
  return buildingRecords.has(recordKey(data, index));
}

function applyBuildingRecord(data, index) {
  if (!data || (index === 1 && data.pending)) return;
  const record = buildingRecords.get(recordKey(data, index));
  if (!record) return;
  const origins = data['evidence' + index] || {};
  for (const field of ['lift', 'use']) {
    if (field === 'use' && data['lift' + index] !== '있어요') continue;
    const key = field + index;
    if (!data[key] && record[field]) {
      data[key] = record[field];
      origins[field] = 'building';
      data['recordAsOf' + index] = record.asOf;
    }
  }
  data['evidence' + index] = origins;
  updateOrigin(data, index);
}

const updateOrigin = buildingAccess.updateSource;

export function originLabel(index, data) {
  if (vehicleOnly(data)) return '';
  const origins = data['evidence' + index] || {};
  const automatic = ['lift', 'use'].filter((key) => origins[key] === 'building' && data[key + index]);
  if (!automatic.length) return '';
  if (automatic.length === 2) return '지난 이사 기록에서 자동 입력';
  return (
    (automatic[0] === 'lift' ? '엘리베이터 유무' : '짐 운반 가능 여부') + '는 이전 기록에서 자동 입력'
  );
}

export {
  sample,
  complexName,
  buildingRecords,
  recordKey,
  hasHistory,
  applyBuildingRecord,
  updateOrigin,
};
