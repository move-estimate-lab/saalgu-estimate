import { applyRateScope } from '@move-estimate-lab/quote-domain/selection';
import { homeCarry } from '@move-estimate-lab/quote-domain';
import { staffOptions } from '../../../entities/plan/model/catalog';

export function applyComparedScope(data, { type, help, staff, source }) {
  applyRateScope(data, { type, help, staff: staffOptions.includes(staff) ? staff : undefined });
  data.serviceSource = source;
  return !!(homeCarry(data) && help);
}
