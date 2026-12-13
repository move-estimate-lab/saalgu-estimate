import { storedContactStep } from '../../../entities/estimate/adapter/review-contact';
import { stage } from '../../navigation/model/stages';

// These fields belong to one conversation turn. A device resume must never
// copy the rest of a history entry (contact forms, DOM focus or an edit).
const replyFields = ['chatTurn', 'chatText', 'chatNote', 'chatStreet', 'placePhase', 'manualFloor'];
const resumeFields = [
  'question',
  'step',
  'trip',
  'vanStep',
  'scopeChosenEarly',
  'resumeAfterChange',
  ...replyFields,
  'expanded',
  'cargo',
  'choosingService',
];

function select(source, fields) {
  return Object.fromEntries(fields.filter((key) => source?.[key] != null).map((key) => [key, source[key]]));
}

export function replyPosition(visit) {
  return select(visit, replyFields);
}

export function savedPosition(position) {
  return select(position, resumeFields);
}

export function livePosition({ flow, van, services, visit, question, trip, estimate, previous }) {
  // An overlay has a history entry but no answer of its own.
  if (flow.edit || flow.sheet || visit?.lookup !== undefined) return previous;
  return {
    vanStep: van.step,
    scopeChosenEarly: van.scopeChosenEarly,
    resumeAfterChange: van.resumeAfterChange,
    step: flow.step,
    question: question.title,
    trip,
    pendingItems: previous?.pendingItems,
    ...replyPosition(visit),
    expanded: flow.expanded,
    savedOrigin: estimate.originPending ? estimate.savedOrigin : undefined,
    savedDestination: estimate.pending ? estimate.savedDestination : undefined,
    quickPending: estimate.quickPending,
    area: estimate.area,
    cargo: flow.step === stage.plan && services.choosingCargo,
    choosingService: flow.step === stage.plan && services.choosingService,
    contacting: flow.step === stage.review && storedContactStep.write(flow.contacting),
  };
}
