import { estimateConditions, estimateKeys } from '@move-estimate-lab/quote-domain/estimate-record';
import { decodeQuote } from '../../../entities/quote/adapter/preview';

type RecordFields = Record<string, unknown>;

function fields(value: unknown): value is RecordFields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readNotes(answers: unknown): Record<string, string> {
  if (answers === undefined) return {};
  if (!fields(answers)) throw Error('상담 메모를 읽지 못했어요.');
  const pairs: [string, string][] = [];
  for (const [label, entry] of Object.entries(answers)) {
    if (!fields(entry)) throw Error('상담 기록을 읽지 못했어요.');
    if (entry.field !== 'note') continue;
    if (typeof entry.value !== 'string') throw Error('상담 메모를 읽지 못했어요.');
    if (entry.value) pairs.push([label, entry.value]);
  }
  return Object.fromEntries(pairs);
}

function estimate(record: object, price: unknown, time?: string) {
  return {
    ...estimateConditions(record),
    time,
    quote: price == null ? undefined : decodeQuote(price),
  };
}

// Reconstruct each version once at the wire boundary. Corrections cannot
// replace contact details or restore a field explicitly removed by the server.
export function readConsultation(raw: RecordFields) {
  const time = typeof raw.time === 'string' ? raw.time : undefined;
  const original = estimate(raw, raw.quote, time);
  const call = raw.consultation ?? {};
  if (!fields(call)) throw Error('상담 기록을 읽지 못했어요.');
  const revision = call.revision ?? 0;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0)
    throw Error('상담 버전을 읽지 못했어요.');
  if (!revision) return { original, current: original, revision, notes: {} };
  if (
    !fields(call.changes) ||
    !Array.isArray(call.removed) ||
    !call.removed.every((key) => typeof key === 'string')
  )
    throw Error('변경한 이사 조건을 읽지 못했어요.');
  const current = estimate({ ...original, ...call.changes }, call.quote, time);
  const removed = new Set(call.removed);
  for (const field of estimateKeys) if (removed.has(field)) Reflect.deleteProperty(current, field);
  return { original, current, revision, notes: readNotes(call.answers) };
}
