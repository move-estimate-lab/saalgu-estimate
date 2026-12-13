import { ActionError } from '../../../shared/model/action-error';
import { decodeQuote } from '../../../entities/quote/adapter/preview';
import { safeTransfer } from '../../draft/transfer';

export function readSharedResponse(raw: unknown) {
  if (!raw || typeof raw !== 'object') throw Error('공유 정보를 읽지 못했어요.');
  if ('denied' in raw && raw.denied) throw new ActionError('번호가 다르거나 만료·폐기된 링크예요.');
  if (
    !('data' in raw) ||
    !raw.data ||
    typeof raw.data !== 'object' ||
    Array.isArray(raw.data) ||
    !('kind' in raw) ||
    (raw.kind !== 'family' && raw.kind !== 'resume') ||
    !safeTransfer(raw.data)
  )
    throw Error('이 링크의 데이터 형식을 확인할 수 없어요.');
  if (raw.kind === 'family') {
    const { size, service, date, quote } = raw.data as Record<string, unknown>;
    if (typeof size !== 'string' || typeof service !== 'string' || typeof date !== 'string')
      throw Error('공유 조건을 읽지 못했어요.');
    return { kind: 'family' as const, data: { size, service, date, quote: decodeQuote(quote) } };
  }
  return { kind: 'resume' as const, data: raw.data as Record<string, unknown> };
}
