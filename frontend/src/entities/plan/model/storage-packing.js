import { storageIncludesPacking, storagePackingChoice, storagePackingChoices, truck } from '@move-estimate-lab/quote-domain';
function storagePackingExplanation(data) {
  if (data.storagePacking === '단순 운송') return '차량까지 직접 옮기고 기사님과 함께 실어요.';
  return storagePackingChoice(data)?.help || '운반만 맡기거나 포장과 새집 정리까지 맡길 수 있어요.';
}
function storagePackingHint(data) {
  if (data.storagePacking === '단순 운송') return storagePackingExplanation(data);
  if (data.storagePacking === '일반이사') return '포장·정리는 직접';
  if (storageIncludesPacking(data)) {
    const kitchen =
      data.storagePacking !== '포장이사'
        ? ''
        : data.storageKitchen === '필요해요'
          ? ' · 주방·옷 포장 포함'
          : data.storageKitchen === '필요 없어요'
            ? ' · 주방·옷은 직접 포장'
            : ' · 주방·옷 포장 미정';
    return '포장비 포함' + kitchen;
  }
  return '포장비 별도';
}
export { storagePackingExplanation, storagePackingHint };

export function availablePackingChoices(plan) {
  if (plan.size === truck || plan.storagePacking === '단순 운송') {
    return [...storagePackingChoices, {
      value: '단순 운송',
      label: '차량만 이용',
      help: '차량까지 직접 옮기고 기사님과 함께 실어요.',
    }];
  }
  return storagePackingChoices;
}
