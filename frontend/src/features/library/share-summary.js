import { estimate } from '../../entities/quote/preview';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { serviceLabel } from '@move-estimate-lab/quote-domain';
import { sharedSizeLabel } from './services/share-summary';

function familySummary(data) {
  return {
    quote: estimate({
      ...data,
      period: '',
    }),
    service:
      hasStorage(data) && data.storagePacking
        ? '보관이사 · 희망 포장 ' + data.storagePacking
        : serviceLabel(data) || '방식 미정',
    size: sharedSizeLabel(data),
    date: data.date || '',
  };
}

export { familySummary };
