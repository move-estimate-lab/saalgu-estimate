import { stage, stageBefore } from '../model/stages';
import { firstIncompleteQuestion } from './question-completion';
import { canVisitVan, vanSteps } from '../model/van-stages';
import { truck } from '@move-estimate-lab/quote-domain';
import { complete, originDeferred } from '../../../entities/address/model/place';
import { services } from '../../../entities/plan/model/catalog';
import { tripText } from '../../../entities/schedule/model/requested-time';
import { rideAnswer } from '../../../entities/plan/model/van-trip';
import { hasAnsweredSchedule, needsHelperAnswer, planReady } from '../../../entities/plan/model/conditions';

export function missingVanStop(data) {
  if (!data.a0 && !originDeferred(data)) return 'origin';
  if (!data.a1 && !data.pending) return 'destination';
  return '';
}

function remainingVanConditions(data) {
  if (!services[data.type] || needsHelperAnswer(data)) return 'scope';
  if (!complete(data, 0)) return 'loading';
  if (!complete(data, 1)) return 'unloading';
  return 'cargo';
}

export function resumeVanStep(data, saved) {
  if (data.size !== truck) return '';
  if (saved && canVisitVan(data, saved)) return saved;
  if (stageBefore(stage.destination, firstIncompleteQuestion(data))) return '';
  return missingVanStop(data) || remainingVanConditions(data);
}

// An explicit empty vanStep belongs to a packed-style edit. Legacy tabs lack the field.
// Only reconstruct an itinerary when doing so will not interrupt an overlay or edit.
export function vanVisitRecovery(data, page, current) {
  if (data.size !== truck || !stageBefore(stage.size, current) || !stageBefore(current, stage.review))
    return { kind: 'none' };
  if (canVisitVan(data, page.vanStep) && (page.edit || vanSteps[page.vanStep].page === current))
    return { kind: 'keep', step: page.vanStep };
  if (page.edit || page.overlay || page.vanStep === '') return { kind: 'none' };
  const step = resumeVanStep(data);
  return step ? { kind: 'enter', step } : { kind: 'route', step: firstIncompleteQuestion(data) };
}

function visit(step, resume = '') {
  return { kind: 'visit', step, resume };
}
function revisit(step) {
  return { kind: 'return', step };
}

export function afterVanConditions(data, position) {
  const { resumeAfterChange: resume } = position;
  const next = remainingVanConditions(data);
  if (next === 'cargo' && resume === 'review')
    return planReady(data) ? { kind: 'route', step: firstIncompleteQuestion(data) } : visit('schedule');
  if (
    (next === 'cargo' || next === resume) &&
    ['loading', 'unloading', 'cargo', 'schedule'].includes(resume) &&
    canVisitVan(data, resume)
  )
    return revisit(resume);
  return visit(next, next === 'cargo' ? '' : resume);
}

export function afterVanStop(data, position, stop) {
  const resume = position.resumeAfterChange;
  if (resume) {
    const missing = missingVanStop(data);
    if (missing) return missing === resume ? revisit(missing) : visit(missing, resume);
    if ((resume === 'destination' && stop === 0) || resume === 'scope') return revisit(resume);
    return afterVanConditions(data, position);
  }
  if (stop === 0) return visit('destination');
  return position.scopeChosenEarly && services[data.type]
    ? visit(remainingVanConditions(data))
    : visit('scope');
}

// Reusing a day does not answer the passenger and pickup questions.
export function nextVanTripQuestion(data) {
  if (!hasAnsweredSchedule(data)) return 'schedule';
  const nextTime = tripText.next(data);
  if (nextTime) return nextTime;
  if (!rideAnswer(data)) return 'ride';
  return 'review';
}

export function afterVanSchedule(data) {
  const missing = missingVanStop(data);
  if (missing) return visit(missing);
  const pending = remainingVanConditions(data);
  if (pending !== 'cargo') return visit(pending, 'review');
  return planReady(data)
    ? { kind: 'route', step: firstIncompleteQuestion(data) }
    : { kind: 'incomplete-schedule' };
}
