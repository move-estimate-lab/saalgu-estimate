// The application composes features. Peers may reuse a feature's direct UI
// exports and contracts. Everything else needs a deliberate public entry.
const publicEntries = {
  account: ['hooks/useAccountContact', 'hooks/useAccountProfile'],
  address: ['hooks/useStopAnswers'],
  consultation: ['brief', 'preparation'],
  draft: ['pending-import', 'plan-library', 'recent-storage', 'transfer'],
  estimate: ['model/draft', 'model/form'],
  inventory: ['customer-photos', 'photo-session'],
  navigation: [
    'controller/chat-position',
    'controller/focus',
    'controller/follow-question',
    'model/history-state',
    'model/interaction',
    'model/question-flow',
    'model/question-state',
    'model/stages',
    'model/tool-session',
    'model/van-position',
    'model/van-stages',
    'services/question-completion',
    'van-navigation',
  ],
  plan: ['hooks/usePlanChoice', 'van-plan'],
  shell: [
    'controller/change-confirmation',
    'controller/dialog-field',
    'controller/field-feedback',
    'controller/reading-position',
    'panel-layout',
    'workspace/host',
    'workspace/host-elements',
    'workspace/route',
    'workspace/tool-host',
  ],
};
const published = new Set(
  Object.entries(publicEntries).flatMap(([owner, entries]) => entries.map((entry) => owner + '/' + entry)),
);

export function privateFeatureImport(source, target) {
  const origin = /^src\/features\/([^/]+)\//.exec(source)?.[1];
  const destination = /^src\/features\/([^/]+)\/(.*)\.[^.]+$/.exec(target);
  if (!origin || !destination || origin === destination[1]) return false;
  const [, feature, entry] = destination;
  return !/^(ui|contracts)\/[^/]+$/.test(entry) && !published.has(feature + '/' + entry);
}
