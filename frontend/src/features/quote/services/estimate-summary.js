import { band } from '@move-estimate-lab/quote-domain';

// Explain only a change that can be attributed to a single line. Do not infer
// the customer's intent from a price difference or a change of service.
function quoteChange(previous, next) {
  if (
    !previous ||
    !next ||
    previous.rangeOnly ||
    next.rangeOnly ||
    (previous.low === next.low && previous.high === next.high)
  )
    return '';
  const key = (line) => JSON.stringify([line.label, line.low, line.high]);
  const added = next.lines.filter((line) => !previous.lines.some((old) => key(old) === key(line)));
  const removed = previous.lines.filter((line) => !next.lines.some((now) => key(now) === key(line)));
  if (added.length === 1 && !removed.length && added[0].high > 0)
    return added[0].summary + ' ' + band(added[0]) + ' 포함';
  if (removed.length === 1 && !added.length) return removed[0].summary + ' 제외';
  return '';
}
export { quoteChange };
