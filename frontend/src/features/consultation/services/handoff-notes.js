import { consultationPlace } from '../brief';
import { inventoryLines } from '../../../entities/inventory/model/summary';
import { issues } from '../../../entities/estimate/services/follow-up';
import { estimateDistanceLabel } from '../../../entities/quote/model/price-labels';
import { planDetails } from '../../../entities/plan/model/display';
import { band, names } from '@move-estimate-lab/quote-domain';
import { deferredScope } from '@move-estimate-lab/quote-domain/selection';
export function handoffNotes(current, quote) {
  const sections = [];
  const add = (title, items) => {
    const lines = items.filter(Boolean);
    if (lines.length)
      sections.push({
        title,
        lines,
      });
  };
  add('이사 계획', [...planDetails(current), estimateDistanceLabel(current)]);
  if (current.size && !quote.rangeOnly) add('예상 비용', [band(quote)]);
  if (quote.rangeOnly && deferredScope(current))
    add('방식별 예상 비용', quote.options.map(option => option.label + ' ' + band(option)));
  names.forEach((name, i) => add(name, consultationPlace(current, i)));
  add('짐 목록', [...inventoryLines(current), current.cargo]);
  add('전체 요청', [...(current.requests || []), current.requestNote]);
  return {
    sections,
    questions: issues(current, {
      requestsShown: true,
    }),
  };
}
