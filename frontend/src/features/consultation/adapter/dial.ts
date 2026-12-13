import { dialConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { decodeQuote } from '../../../entities/quote/adapter/preview';
import type { DialReceipt, DialTicket } from '../model/dial-ticket';

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function dialReceipt(raw: unknown): DialReceipt | null {
  if (object(raw) && raw.ticket === null) return null;
  const ticket = object(raw) && raw.ticket;
  if (!object(ticket) || typeof ticket.id !== 'string' || !ticket.id ||
      typeof ticket.code !== 'string' || !/^\d{6}$/.test(ticket.code) ||
      typeof ticket.expires !== 'number' || !Number.isSafeInteger(ticket.expires)) {
    throw Error('상담번호를 확인하지 못했어요.');
  }
  return { id: ticket.id, code: ticket.code, expires: ticket.expires };
}

export function readDialTicket(raw: unknown): DialTicket | null {
  const receipt = dialReceipt(raw);
  if (!receipt) return null;
  if (!object(raw) || !object(raw.ticket) || !object(raw.ticket.conditions))
    throw Error('상담 내용을 읽지 못했어요.');
  return {
    receipt,
    estimate: dialConditions(raw.ticket.conditions),
    quote: decodeQuote(raw.ticket.quote),
  };
}

export function dialIssueResult(raw: unknown) {
  return { receipt: dialReceipt(raw), conflict: object(raw) && raw.conflict === true };
}

export function dialIsActive(raw: unknown) {
  return object(raw) && raw.active === true;
}
