

// Values are persisted in existing estimates and callback drafts.
export const storagePackingChoices = [{
  value: '포장이사',
  label: '포장이사',
  help: '업체가 짐을 싸고 새집에서 정리해요.',
  includesPacking: true
}, {
  value: '반포장이사',
  label: '반포장이사',
  help: '업체가 짐을 싸고, 새집 정리는 직접 해요.',
  includesPacking: true
}, {
  value: '일반이사',
  label: '일반이사',
  help: '포장과 정리는 직접 하고 운반만 맡겨요.',
  includesPacking: false
}, {
  value: '미정',
  label: '나중에 정하기',
  help: '우선 포장비를 빼고 계산해요.',
  includesPacking: false
}];

export function storagePackingChoice(data) {
  return storagePackingChoices.find(choice => choice.value === data.storagePacking);
}

export function storageIncludesPacking(data) {
  return !!storagePackingChoice(data)?.includesPacking;
}
