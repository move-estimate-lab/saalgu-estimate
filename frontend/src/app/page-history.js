import { createIdentifier } from '../shared/browser/identifier';
import {
  stage,
  stageBefore,
  stopForStage,
} from '../features/navigation/model/stages';
import { inventoryAfterServiceEdit } from '../entities/inventory/model/packing-check';
import { firstIncompleteQuestion, householdVisit } from '../features/navigation/services/question-completion';
import { showingTrip } from '../features/navigation/current-trip';
import { fallbackDestination, editReturnDistance } from '../features/navigation/services/back-route';
import { committed, d, estimateDraft } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { rememberPhotos } from '../features/inventory/model/photos';
import { suspendEstimate } from '../features/navigation/model/estimate-history';
import { pageHistory } from '../features/navigation/model/history-state';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { enterVanStep, onVanStep, previousVanStep } from '../features/navigation/van-navigation';
import { vanFlowState } from '../features/navigation/model/van-position';
import { servicesState } from '../features/navigation/model/question-state';
import { save } from './persist-estimate';
import { checklistPosition } from '../features/review/controller/checklist-position';
import { questionViewport, returnSelector } from '../features/navigation/controller/focus';
import { followQuestion } from '../features/navigation/controller/follow-question';
import { showNextQuestion } from './show-next-question';
import { draw } from './render';
import { showingCarry } from '../features/address/current-phase';
import { displayedProgress } from './navigation/progress';
function begin(place = {}) {
  pageHistory.id = createIdentifier();
  pageHistory.parentPageId = null;
  history.replaceState(
    {
      run: pageHistory.run,
      id: pageHistory.id,
    },
    '',
  );
  pageHistory.pages[pageHistory.id] = place;
  save();
}
function push() {
  const viewport = questionViewport();
  save();
  if (pageHistory.pages[pageHistory.id])
    Object.assign(pageHistory.pages[pageHistory.id], viewport, {
      trigger: returnSelector(),
      checklist: checklistPosition(),
    });
  pageHistory.parentPageId = pageHistory.id;
  pageHistory.id = createIdentifier();
  history.pushState(
    {
      run: pageHistory.run,
      id: pageHistory.id,
    },
    '',
  );
}
export function beginRelatedEstimate(next, previous = committed) {
  push();
  rememberPhotos(previous);
  suspendEstimate(pageHistory.pages, pageHistory.parentPageId, previous);
  pageHistory.pages[pageHistory.id] = { beginsEstimate: true };
  estimateDraft.replace(next);
}

function pushServiceChoice(nextType, previousType = d.type, previousSource = d.serviceSource) {
  const fromSchedule = !!document.querySelector('main #dateQuestion');
  if (fromSchedule && previousType !== nextType) {
    const previousId = pageHistory.id;
    push();
    Object.assign(pageHistory.pages[previousId], { scheduleService: previousType, scheduleSource: previousSource });
    pageHistory.pages[pageHistory.id] = {
      scheduleService: nextType,
    };
  } else if (!questionFlow.edit && !fromSchedule && nextType !== '단순 운송') {
    servicesState.choosingService = true;
    push();
  }
}
function route(requested, { chatTurn } = {}) {
  const visit = !questionFlow.edit && householdVisit(d, requested);
  const n = visit?.step ?? requested;
  push();
  vanFlowState.step = vanFlowState.resumeAfterChange = '';
  servicesState.choosingCargo = false;
  if (chatTurn) pageHistory.pages[pageHistory.id] = { chatTurn };
  questionFlow.choosingHelp = false;
  servicesState.choosingService = false;
  questionFlow.expanded = false;
  questionFlow.trip = n === stage.destination && questionFlow.step === stage.origin && vehicleOnly(d);
  questionFlow.step = n;
  if (stopForStage(n) !== undefined)
    pageHistory.pages[pageHistory.id] = {
      placePhase: visit?.placePhase ?? 'search',
    };
  questionFlow.contacting = false;
  showNextQuestion();
  save();
}
function back() {
  if (pageHistory.parentPageId) {
    // A dismissed inventory dialog still occupies forward history. Only
    // address frames can add nested entries. Trim forward history before counting those.
    if (
      questionFlow.sheet === 'search' ||
      (questionFlow.sheet === 'call' && pageHistory.pages[pageHistory.id].usedLookup)
    ) {
      history.pushState(
        {
          run: pageHistory.run,
          id: pageHistory.id,
          searchBoundary: true,
        },
        '',
      );
      history.go(-1 - Math.max(1, history.length - pageHistory.pages[pageHistory.id].depth));
    } else history.back();
    return;
  }
  const visit = pageHistory.pages[pageHistory.id];
  const trip = showingTrip();
  const destination = fallbackDestination({
    estimate: d,
    step: questionFlow.step,
    trip,
    visit,
    vanStep: onVanStep() ? vanFlowState.step : '',
    carryVisible:
      !visit?.placePhase &&
      !trip &&
      stopForStage(questionFlow.step) !== undefined &&
      showingCarry(stopForStage(questionFlow.step)),
  });
  if (destination.kind === 'place') {
    visit.placePhase = destination.phase;
    if (destination.phase !== 'carry') delete visit.manualFloor;
  } else {
    delete visit?.placePhase;
    delete visit?.manualFloor;
    if (destination.kind === 'stay') return;
    if (destination.kind === 'van-previous' || destination.kind === 'van-schedule') {
      if (destination.kind === 'van-previous') previousVanStep();
      else enterVanStep('schedule');
      showNextQuestion();
      return save();
    }
    questionFlow.step = destination.step;
    questionFlow.trip = destination.trip;
  }
  draw();
  save();
}
function startEdit(options = {}) {
  push();
  questionFlow.expanded = false;
  questionFlow.edit = {
    ...options,
    returnId: pageHistory.parentPageId,
    data: structuredClone(d),
    progress: displayedProgress,
    captionOffset: pageHistory.pages[pageHistory.parentPageId].captionOffset,
  };
  estimateDraft.activate(questionFlow.edit.data);
}
function leaveEdit() {
  const distance = editReturnDistance(pageHistory.pages, pageHistory.id, questionFlow.edit.returnId);
  if (distance > 1) return history.go(-distance);
  back();
}
// Back restores the owning schedule visit. An edited service supersedes
// that one snapshot, without changing older Back entries.
export function syncScheduleVisit(target, estimate) {
  if (!target?.scheduleService) return;
  target.scheduleService = estimate.type;
  target.scheduleSource = estimate.serviceSource;
}
export function revisitNewInventoryQuestions(visit, previous, next) {
  if (visit?.s !== stage.review || visit.contacting || visit.edit || pageHistory.pages[visit.parent]?.overlay === 'call') return;
  const chatTurn = inventoryAfterServiceEdit(previous, next);
  if (chatTurn) questionFlow.afterClose = () => route(stage.packingInventory, { chatTurn });
}

function doneEdit() {
  // A service edit can be opened inside an unsaved schedule edit.
  // Apply it only to that draft so cancelling the outer edit still works.
  const target = pageHistory.pages[questionFlow.edit.returnId || pageHistory.parentPageId];
  const outer = target?.edit;
  syncScheduleVisit(target, d);
  if (outer) outer.data = structuredClone(d);
  else {
    revisitNewInventoryQuestions(target, committed, d);
    estimateDraft.commit();
  }
  questionFlow.edit.data = structuredClone(d);
  if (
    !outer && !questionFlow.afterClose &&
    target?.s === stage.review &&
    stageBefore(firstIncompleteQuestion(committed), stage.review)
  ) {
    questionFlow.afterClose = () => followQuestion(document.querySelector('#remainingReviewNotice'));
  }
  save();
  leaveEdit();
}
export { begin, push, pushServiceChoice, route, back, startEdit, leaveEdit, doneEdit };
