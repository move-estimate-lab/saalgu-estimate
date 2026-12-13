import { ComparisonCard } from './ComparisonCard';

export function comparisonCharge(rate, children) {
  return (
    <ComparisonCard.Rate
      fixed={rate.fixed}
      data-tool={rate.previewVehicle ? 'previewVan' : 'applyService'}
      data-value={rate.previewVehicle ? 'vehicle' : rate.type}
      aria-pressed={rate.previewVehicle ? rate.selected : undefined}
    >
      {children}
      {!rate.fixed && (
        <ComparisonCard.Action>{rate.previewVehicle ? '보기' : '선택'}</ComparisonCard.Action>
      )}
    </ComparisonCard.Rate>
  );
}
