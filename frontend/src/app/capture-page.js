import { replyPosition } from '../features/draft/adapter/conversation-position';
import { storedContactStep } from '../entities/estimate/adapter/review-contact';
import { stage } from '../features/navigation/model/stages';
import { d } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { homeCarry } from '@move-estimate-lab/quote-domain';
import { vanFlowState } from '../features/navigation/model/van-position';
import { openSections } from '../features/navigation/reading-sections';
import { needsHelperAnswer } from '../entities/plan/model/conditions';
import { servicesState } from '../features/navigation/model/question-state';
export function snapshot() {
  return {
    s: questionFlow.step,
    beginsEstimate: pageHistory.pages[pageHistory.id]?.beginsEstimate,
    ...replyPosition(pageHistory.pages[pageHistory.id]),
    chatReturn: pageHistory.pages[pageHistory.id]?.chatReturn,
    choosingDraft: draftResume.choosingDraft,
    scheduleService: pageHistory.pages[pageHistory.id]?.scheduleService ? d.type : undefined,
    scheduleSource: pageHistory.pages[pageHistory.id]?.scheduleService ? d.serviceSource : undefined,
    paused: draftResume.paused,
    trip: questionFlow.trip,
    contacting: storedContactStep.write(questionFlow.contacting),
    vanStep: vanFlowState.step,
    scopeChosenEarly: vanFlowState.scopeChosenEarly,
    resumeAfterChange: vanFlowState.resumeAfterChange,
    edit: questionFlow.edit,
    overlay: questionFlow.sheet,
    expanded: questionFlow.expanded,
    parent: pageHistory.parentPageId,
    trigger: pageHistory.pages[pageHistory.id]?.trigger,
    manualText: pageHistory.pages[pageHistory.id]?.manualText,
    lookup: pageHistory.pages[pageHistory.id]?.lookup,
    opened: openSections(),
    choosingService: servicesState.choosingService,
    choosingCargo: servicesState.choosingCargo,
    choosingHelp:
      questionFlow.step === stage.plan &&
      !servicesState.choosingCargo &&
      !servicesState.choosingService &&
      homeCarry(d) &&
      (questionFlow.choosingHelp || needsHelperAnswer(d)),
    scroll: scrollY,
    usedLookup: pageHistory.pages[pageHistory.id]?.usedLookup,
    depth: pageHistory.pages[pageHistory.id]?.depth || history.length,
  };
}
