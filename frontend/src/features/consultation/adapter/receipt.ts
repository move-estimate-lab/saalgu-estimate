import { decodeQuote } from '../../../entities/quote/adapter/preview';
import type { ReceiptResponse } from '../contracts/submission';

export function readSubmissionReceipt(raw: unknown) {
  if (!raw || typeof raw !== 'object' || !('receipt' in raw) || typeof raw.receipt !== 'string')
    throw Error('저장된 접수 번호를 확인하지 못했어요. 다시 시도해 주세요.');
  const { receipt, phone, quote } = raw as ReceiptResponse;
  if (!quote || (phone !== undefined && typeof phone !== 'string'))
    throw Error('저장된 견적 금액을 확인하지 못했어요. 다시 시도해 주세요.');
  return { receipt, phone, quote: decodeQuote(quote) };
}
