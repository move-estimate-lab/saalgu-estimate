import { tariffText } from '../../../entities/quote/model/tariff-text';
import { chargeFor } from '../../../entities/quote/model/charges';
import { band } from '@move-estimate-lab/quote-domain';

function storageNote(type, q) {
  if (type !== '보관이사') return '';
  const fee = chargeFor(q, 'storage');
  const label = fee ? '보관료 ' + band(fee) + ' 포함' : tariffText.storage.extra;
  return (
    <small className="storage-fee">
      {label}
      {q.pendingCosts.includes('포장') ? ' · 포장비 별도' : ''}
    </small>
  );
}

export { storageNote };
