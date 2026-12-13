import { truck } from '@move-estimate-lab/quote-domain';
export function panelBackAction({ page, parentPage = undefined, size, vanRateView, value, inCall, fromComparison, costReturn }) {
  if (page === 'side')
    return { command: parentPage === 'library' ? 'previousPanel' : 'library', label: '견적 저장함으로 돌아가기', icon: 'back' };
  if (page === 'calendar' && !parentPage && !costReturn) return null;
  if (page === 'guide' && value?.includes('/')) {
    return { command: 'guide', value: value.slice(0, value.lastIndexOf('/')), label: '이전 질문', icon: 'back' };
  }
  if (page === 'guide' && value === 'start' && !parentPage) return null;
  if (parentPage === 'compare' && (page === 'compare' || (page === 'guide' && value === 'start')))
    return { command: 'previousPanel', label: '비용 비교로 돌아가기', icon: 'back' };
  if (page === 'exportQuote') {
    if (parentPage === 'library') return {command:'library', label:'견적 저장함', icon:'back'};
    if (parentPage === 'quote') return {command:'quote', label:'비용 상세', icon:'back'};
    return null;
  }
  if (page === 'compare' && size === truck && vanRateView === 'ratesFromConditions' && !value)
    return {
      command: 'matchVan',
      label: '내 조건',
      icon: 'back',
    };
  const showCost =
    !inCall && !fromComparison && size && !['more', 'quote', 'compare', 'storageScope'].includes(page);
  if (!showCost && !(page === 'compare' && (costReturn || size !== truck))) return null;
  return {
    command: 'quote',
    label: costReturn ? '비용 상세로 돌아가기' : '비용 상세',
    icon: costReturn ? 'back' : 'receipt',
  };
}
