import { requestDemo } from '../../../shared/api/request';

export function previewQuote(conditions: object): Promise<unknown> {
  return requestDemo('preview', { conditions });
}
