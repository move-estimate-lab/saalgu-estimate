import { chargeKind } from '../../../entities/quote/adapter/charge';
import { band } from '@move-estimate-lab/quote-domain';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { handlingBasis } from '../../../entities/inventory/model/summary';

export function displayedCharges(lines: Preview['lines'], data?: EstimateForm) {
  return lines.map(line => ({
    label: chargeKind(line) === 'handling' && data?.inventory?.length ? handlingBasis(data) : line.label,
    amount: line.low === 0 && line.high === 0 ? '추가금 없음' : band(line)
  }));
}
