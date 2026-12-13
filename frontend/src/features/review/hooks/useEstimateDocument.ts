import { useSyncExternalStore } from 'react';
import { previewKey, previewQuery } from '../../../entities/quote/query/preview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { Preview } from '../../../entities/quote/contracts/preview';
import { estimate as calculatePreview } from '../../../entities/quote/preview';
import { estimateDocument, type EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';

interface EstimateSource {
  data: EstimateForm;
  document?: EstimateDocument;
  price?: Preview;
  readOnly?: boolean;
  costNotes?: boolean;
}

export function useEstimateDocument(source: EstimateSource) {
  const live = !source.document && !source.price && !source.readOnly;
  const key = live ? previewKey(source.data) : undefined;
  const result = useSyncExternalStore(previewQuery.subscribe, () =>
    key ? previewQuery.read(key) : undefined,
  );
  if (source.document) return source.document;
  const price =
    source.price ??
    (result?.status === 'ready' ? result.quote : live ? calculatePreview(source.data) : undefined);
  return estimateDocument({ data: source.data, price }, { includePrice: source.costNotes ?? true, includePendingHelp: true });
}
