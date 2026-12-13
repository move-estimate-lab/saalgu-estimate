import { applyRateScope, readSelection, vanScopes } from '@move-estimate-lab/quote-domain/selection';
import { homeCarry, helperAnswer, serviceLabel } from '@move-estimate-lab/quote-domain';
import { unknownServiceAnswer } from './service-cards';
import { normalizedServiceChoice } from './catalog';

// A stop's address and its carrying conditions are separate decisions.
// A partially saved quote can resume even if it predates this itinerary.
const labels = {
  vehicle: {
    confirm: '차량만 선택하고 계속',
    title: '차량만 필요해요',
    detail: '차까지 직접 옮기고 기사님과 싣고 내려요',
  },
  together: {
    confirm: '기사님과 함께 운반하기',
    title: '기사님과 함께 들어요',
    detail: '집 안부터 함께 옮겨요',
  },
  crew: {
    confirm: '집 안까지 운반 맡기기',
    title: '집 안까지 맡길게요',
    detail: '포장·정리만 직접 해요 · 추가 인력 1명',
  },
};
const vanOptions = [
  ...vanScopes.map((scope) => ({ ...scope, ...labels[scope.key] })),
  {
    key: 'unsure',
    confirm: undefined,
    help: undefined,
    type: '상담 후 결정',
    title: unknownServiceAnswer,
    detail: '',
  },
];

function selectedVanOption(data) {
  if (homeCarry(data) && helperAnswer(data, 0) !== helperAnswer(data, 1)) return null;
  const selection = readSelection(data);
  const type =
    selection.packing || normalizedServiceChoice(selection.storage ? data.storagePacking : data.type);
  return vanOptions.find(
    (option) => option.type === type && (!option.help || option.help === helperAnswer(data, 0)),
  );
}

// Prices can be applied before the helper count is known, or after
// choosing different help at each stop. Both still have a valid scope.
export function vanScopeAnswer(data) {
  const selected = selectedVanOption(data);
  if (selected) return selected.title;
  if (homeCarry(data)) {
    const origin = helperAnswer(data, 0);
    const destination = helperAnswer(data, 1);
    if (origin === destination && (!origin || origin === '미정')) return '집 안 운반 · 도울 인원 미정';
  }
  return serviceLabel(data);
}

function chooseVanOption(data, option) {
  applyRateScope(data, option);
}

// Comparing a different crew must not overwrite either stop until the customer applies it.
function vanComparisonDraft(data, key) {
  const option = vanOptions.find((item) => item.key === key && item.key !== 'unsure');
  if (!option) return data;
  const candidate = structuredClone(data);
  chooseVanOption(candidate, option);
  return candidate;
}

export { vanOptions, selectedVanOption, chooseVanOption, vanComparisonDraft };
