import { clearInvalidGroundCarry, rememberConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import {
  complexName,
  hasFloor,
  needsWay,
  sample,
} from '../../entities/address/model/place';

function migrate(data) {
  if (!data) return;
  for (const key of ['a0', 'a1']) {
    if (data[key] === '체험용 ' + sample || data[key] === '체험용 ' + complexName)
      data[key] = data[key].slice(4);
  }
  if (data.requests?.includes('보관 이사')) {
    data.requests = data.requests.filter((value) => value !== '보관 이사');
    if (!hasStorage(data)) data.legacyStorage = true;
  }
  for (const i of [0, 1])
    if (needsWay(data, i) && data['way' + i] === '엘리베이터') delete data['way' + i];
  if (data.type?.includes(' · ')) data.type = data.type.split(' · ').pop();
  if (['21~30평', '31평 이상'].includes(data.size)) {
    data.previousSize = data.size;
    delete data.size;
  }
  for (const i of [0, 1]) {
    for (const stop of [data, i ? data.savedDestination : data.savedOrigin]) {
      if (!stop) continue;
      const key = 'check' + i;
      if (stop[key] === '날짜 변경') delete stop[key];
      else if (stop[key] === '층수·날짜 변경') stop[key] = '층수 변경';
    }
    clearInvalidGroundCarry(data, i);
    if (data['lift' + i] && !data['baseline' + i] && !data['check' + i] && hasFloor(data, i))
      rememberConditions(data, i);
  }
}

export { migrate };
