import { stopChoiceLines } from '../../../entities/estimate/adapter/stops';
import { transportAnswer } from '../../../entities/address/model/lift-access';
import { helperAnswerForSummary } from '../../../entities/address/model/transport-options';
import { planDetails, helperSummary } from '../../../entities/plan/model/display';
import { inventoryLines } from '../../../entities/inventory/model/summary';
import { estimateDistanceLabel } from '../../../entities/quote/model/price-labels';
import { sharedCarryRole } from '../../../entities/address/model/route-labels';
import { authText } from '../../../entities/contact/model/verification';
import { names, vehicleOnly, truck } from '@move-estimate-lab/quote-domain';
import { addressParts } from '../../../entities/address/model/place';
export function receiptDetailRows(data) {
  const plan = [
    ...planDetails(data),
    data.size === truck && data.cargo && '짐 메모 · ' + data.cargo,
    ...inventoryLines(data).map(line => '확인한 짐 · ' + line),
    estimateDistanceLabel(data),
  ].filter(Boolean);
  const sharedRole = sharedCarryRole(data);
  const stops = names.map((name, i) => {
    const facts = [...addressParts(data, i)];
    if (!vehicleOnly(data) && !(i && data.pending))
      facts.push(transportAnswer(data, i), ...stopChoiceLines(data, i), data['n' + i]);
    if (!sharedRole && helperAnswerForSummary(data, i)) facts.push(helperSummary(data, i));
    const values = facts.filter(Boolean);
    return { label: name, values: values.length ? values : ['미입력'] };
  });
  return [
    { label: '신청자', values: [data.name, authText(data)].filter(Boolean) },
    { label: '희망 연락 시간', values: [data.contactTime].filter(Boolean) },
    { label: '운반', values: [sharedRole].filter(Boolean) },
    { label: '이사 계획', values: plan.length ? plan : ['미입력'] },
    ...stops,
    {
      label: '요청 사항',
      values: [...(data.requests || []), data.size !== truck && data.cargo, data.requestNote].filter(
        Boolean,
      ),
    },
    { label: '사진', values: data.photoConsent ? ['첨부함'] : [] },
  ].filter((row) => row.values.length);
}
