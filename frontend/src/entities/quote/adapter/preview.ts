import type { Charge, Preview } from '../contracts/preview';

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function priceRange(value: unknown): value is { low: number; high: number } & Record<string, unknown> {
  return (
    object(value) &&
    typeof value.low === 'number' &&
    Number.isSafeInteger(value.low) &&
    typeof value.high === 'number' &&
    Number.isSafeInteger(value.high) &&
    0 <= value.low &&
    value.low <= value.high
  );
}

function textList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function isStop(value: unknown): value is 0 | 1 {
  return value === 0 || value === 1;
}

function validCharge(line: unknown): line is Charge {
  return (
    priceRange(line) &&
    typeof line.label === 'string' &&
    typeof line.summary === 'string' &&
    (line.kind === undefined || (typeof line.kind === 'string' && /^[a-zA-Z_]\w{0,63}$/.test(line.kind))) &&
    (line.kind === 'carry' ? isStop(line.stop) : line.stop === undefined)
  );
}

function validOption(option: unknown) {
  return (
    priceRange(option) &&
    typeof option.type === 'string' &&
    typeof option.label === 'string' &&
    (option.help === undefined ||
      (typeof option.help === 'string' && ['있음', '없음', '미정'].includes(option.help))) &&
    (option.staff === undefined ||
      (typeof option.staff === 'string' && ['필요해요', '필요 없어요', '상담 후 결정'].includes(option.staff))) &&
    (option.carryExtra === undefined || typeof option.carryExtra === 'boolean') &&
    typeof option.storageExtra === 'boolean'
  );
}

function isPreview(value: unknown): value is Preview {
  if (
    !priceRange(value) ||
    typeof value.vehicle !== 'string' ||
    typeof value.version !== 'string' ||
    typeof value.distanceBasis !== 'string' ||
    !textList(value.missing) ||
    !Array.isArray(value.lines) ||
    !value.lines.every(validCharge)
  )
    return false;
  if (
    value.quotedOn !== undefined &&
    (typeof value.quotedOn !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value.quotedOn) ||
      !Number.isFinite(Date.parse(value.quotedOn)) ||
      new Date(value.quotedOn).toISOString().slice(0, 10) !== value.quotedOn)
  )
    return false;

  const { fixedAmount, pendingCosts, pendingCarryStops: stops, lines } = value;
  if (value.rangeOnly === true) {
    // Saved comparisons predating common charges have no pendingCosts.
    return (
      fixedAmount === undefined &&
      stops === undefined &&
      !lines.length &&
      (pendingCosts === undefined || textList(pendingCosts)) &&
      Array.isArray(value.options) &&
      value.options.length > 0 &&
      value.options.every(validOption) &&
      value.options.reduce((min, option) => Math.min(min, option.low), Infinity) === value.low &&
      value.options.reduce((max, option) => Math.max(max, option.high), 0) === value.high
    );
  }
  if ((value.rangeOnly !== undefined && value.rangeOnly !== false) || !textList(pendingCosts)) return false;
  if (
    fixedAmount !== undefined &&
    (pendingCosts.length || fixedAmount !== value.low || value.low !== value.high || value.low <= 0)
  )
    return false;
  if (
    stops !== undefined &&
    (!Array.isArray(stops) ||
      !stops.every(isStop) ||
      new Set(stops).size !== stops.length ||
      Boolean(stops.length) !== pendingCosts.includes('운반'))
  )
    return false;

  // Legacy receipts do not have charge identifiers, but their amounts must still add up.
  const identified = lines.some((line) => line.kind !== undefined);
  return (
    lines.length > 0 &&
    lines.reduce((sum, line) => sum + line.low, 0) === value.low &&
    lines.reduce((sum, line) => sum + line.high, 0) === value.high &&
    (!identified ||
      (lines.every((line) => line.kind !== undefined) && (!pendingCosts.includes('운반') || stops !== undefined)))
  );
}

export function decodeQuote(value: unknown): Preview {
  if (!isPreview(value)) throw Error('견적 결과를 읽지 못했어요.');
  return value;
}

export function decodePreviewResponse(raw: unknown) {
  return decodeQuote(object(raw) ? raw.quote : undefined);
}
