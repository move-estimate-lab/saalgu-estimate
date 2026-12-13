import { looseAnswerValue } from '../../../entities/inventory/model/packing-check';
import { optionExclusions } from '../../../entities/quote/model/pending-cost';
import { band, isKnownService } from '@move-estimate-lab/quote-domain';
import { planSummaryLabel as libraryResumeLabel } from '../../../entities/plan/model/display';

function libraryTime(timestamp) {
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  }).format(timestamp);
}

export { libraryResumeLabel, libraryTime };

// Only a local draft can have a not-yet-sent street. Keep this preview out
// of the export and comparison, where only confirmed addresses belong.
export function savedHeading({ plan, version }) {
  const { resume, inactive, price } = plan;
  const amount = price.rangeOnly ? '방식별 예상 비용' : band(price);
  if (!resume) {
    const loose = version && inactive && looseAnswerValue(inactive);
    return {
      title: amount,
      detail: '',
      status: version ? '저장본 ' + version : '저장',
      retained: loose ? '포장으로 바꾸면 잔짐 ' + loose : '',
    };
  }
  const pendingStreet = resume.chatStreet?.trim();
  return {
    title: resume.question || '작성 중인 견적',
    detail: pendingStreet || (price.rangeOnly ? '' : amount),
    status: version ? '작성 중 · 저장본 ' + version : '작성 중',
    retained: '',
  };
}

function total(price) {
  if (!price.rangeOnly) return band(price);
  return price.options?.length ? '방식별 금액' : '방식별 기록 없음';
}

function rates(data, price) {
  const entries = new Map();
  for (const option of price.options || []) {
    const label = option.help ? option.label : option.type;
    entries.set(label, [band(option), optionExclusions(option)].filter(Boolean).join('\n'));
  }
  if (!price.rangeOnly && isKnownService(data.type)) entries.set(data.type, band(price));
  return entries;
}

function chargeLines(price) {
  const entries = new Map();
  for (const line of price.lines || []) {
    const amount = band(line);
    const other = entries.get(line.label);
    entries.set(line.label, other ? other + '\n' + amount : amount);
  }
  return entries;
}

function lines(current, saved) {
  return Array.from(new Set([...current.keys(), ...saved.keys()]), (label) => ({
    label,
    current: current.get(label) || '',
    saved: saved.get(label) || '',
  })).filter((row) => row.current || row.saved);
}

export function compareExclusions(current, saved) {
  const left = new Set(current);
  const right = new Set(saved);
  return {
    common: [...left].filter((note) => right.has(note)).join(' · '),
    current: [...left].filter((note) => !right.has(note)).join(' · '),
    saved: [...right].filter((note) => !left.has(note)).join(' · '),
  };
}

// Pure differences. A snapshot keeps the prices it was saved with, even if
// a legacy record has no per-service breakdown.
export function compareConditions(current, saved) {
  const rows = lines(new Map(Object.entries(current)), new Map(Object.entries(saved)));
  return {
    changes: rows.filter((row) => row.current !== row.saved),
    common: rows.filter((row) => row.current === row.saved),
  };
}

export function comparePrices({ data, price: now }, { data: prior, price: saved }) {
  const compareOptions = now.rangeOnly || saved.rangeOnly;
  const charges = compareOptions
    ? lines(rates(data, now), rates(prior, saved))
    : lines(chargeLines(now), chargeLines(saved));
  const changes = charges.filter((row) => row.current !== row.saved);
  const common = compareOptions ? charges.filter((row) => row.current === row.saved) : [];
  return { amount: { current: total(now), saved: total(saved) }, changes, common };
}
