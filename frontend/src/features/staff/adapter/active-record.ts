import { estimateDocument } from '../../../entities/estimate/adapter/estimate-document';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { StaffCase } from '../model/active-case';
import type { CaseVersion } from '../model/estimate-route';
import type { readStaffDetail } from './responses';

export function caseHeader({
  owner,
  record,
  version,
}: {
  owner: StaffCase['owner'];
  record: ReturnType<typeof readStaffDetail>;
  version: CaseVersion;
}): StaffCase {
  const { revision } = record.estimate;
  return {
    owner,
    status: record.status,
    ...record.customer,
    photos: record.photos,
    revision,
    viewVersion: revision ? version : 'after',
  };
}

export function caseEstimateCard(data: EstimateForm & { quote?: Preview }) {
  const price = data.quote;
  return {
    data,
    price,
    readOnly: true,
    costDetailAction: true,
    document: estimateDocument(
      { data, price },
      { includePrice: true, includePendingHelp: true, audience: 'staff' },
    ),
  };
}
