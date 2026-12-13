import { rememberReviewFields } from '../features/review/controller/changed-answers';
import { prepareChatAdvance, positionChatTurn } from '../features/navigation/controller/chat-position';
import { currentChatTurn, reviewingItemWork } from './navigation/current-conversation';
import { questionView, reviewThread } from '../features/conversation/adapter/question-view';
import { ChatHistory } from '../features/conversation/ui/ChatHistory';
import { rememberReturn } from './chat-draft';
import { onVanStep } from '../features/navigation/van-navigation';
import { PlanSelectionContext, type PlanSelectionHandler } from '../features/plan/hooks/usePlanChoice';
import { FloorPageContext, type FloorPageHost } from '../features/address/ui/FloorPageHost';
import { BrandHeader } from '../shared/ui/BrandHeader';
import {editorRequestId} from '../features/shell/workspace/route';
import { applyEntryContact } from '../features/contact/services/entry-contact';
import { currentProfile } from '../features/account/model/current-profile';
import { stage, stageBefore } from '../features/navigation/model/stages';
import { firstIncompleteQuestion } from '../features/navigation/services/question-completion';
import brandLogo from '../features/shell/assets/logo.svg?inline';
import { d } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { recentDraft } from '../features/draft/drafts';
import { savedPlans } from '../features/draft/plan-library';
import { resumeCard } from '../features/draft/adapter/resume-card';
import { releasePage, renderContent } from '../shared/ui/root';
import { draftChoice } from '../features/draft/ui/ResumeChoice';
import { serviceFooter } from '../features/shell/ui/CompanyFooter';
import { pausedPage } from './ui/EstimateTools';
import { CallEntry } from '../features/consultation/ui/CallEntry';
import { renderPage } from './presentation';
import { EstimateQuestions } from './estimate-pages';
import { introduceAnswer } from '../features/navigation/controller/answer-transition';
import { refreshStorage } from '../features/plan/question-controller';
import { refreshQuote } from './quote/refresh';
import { alignDock } from './navigation/dock';
import { observeBars } from './navigation/viewport';
import { syncRequired } from '../features/contact/controller/consents';
import { cancelReveal } from '../features/shell/controller/reading-position';
const captionStyle = 'sg:@max-[16rem]/form-page:col-span-full! sg:[@media(max-height:540px)]:sr-only sg:block sg:mx-1 sg:mb-3 sg:mt-[calc(-1*var(--caption-offset,0px))] sg:text-note sg:font-label sg:not-italic sg:text-muted sg:leading-[1.45]';

let planSelection: PlanSelectionHandler;
export function bindPlanSelection(select: PlanSelectionHandler) {
  planSelection = select;
}

let floorHost: FloorPageHost;
export function bindFloorPage(host: FloorPageHost) {
  floorHost = host;
}

function draw(top = true, { restoring = false } = {}) {
  if (draftResume.choosingDraft) {
    const recent = recentDraft();
    if (recent) {
      releasePage(document.querySelector('#app'));
      renderContent(
        document.querySelector('#app'),
        <>
          <BrandHeader><BrandHeader.Logo logo={brandLogo} /><CallEntry variant="resume" /></BrandHeader>
          <main className="sg:flex-1 sg:px-4 sg:py-5">{draftChoice(resumeCard(recent, savedPlans().length))}</main>
          {serviceFooter()}
        </>,
      );
      if (top)
        window.scrollTo({
          top: 0,
          behavior: 'instant',
        });
      return;
    }
    draftResume.choosingDraft = false;
  }
  if (draftResume.paused) {
    releasePage(document.querySelector('#app'));
    renderContent(document.querySelector('#app'), pausedPage());
    return;
  }
  const contacting =
    questionFlow.step === stage.review && questionFlow.contacting && firstIncompleteQuestion(d) === stage.review;
  if (contacting || questionFlow.step === stage.legacyContact) applyEntryContact(d, currentProfile.read());
  const callbackReview = questionFlow.step === stage.review && pageHistory.pages[pageHistory.parentPageId]?.overlay === 'call';
  const id = currentChatTurn();
  const thread = id ? questionView(d, { id, van: onVanStep(), reviewingWork: reviewingItemWork() }) : undefined;
  const review = !editorRequestId && !callbackReview && !contacting &&
    !questionFlow.edit && questionFlow.step === stage.review;
  const surface = thread || review ? 'chat' : 'document';
  // The contact page already has a persistent heading. A second visible
  // caption above the fields reappears as the keyboard closes.
  const compactCaption = surface === 'chat' || !!contacting;
  const content = <EstimateQuestions thread={thread} />;
  const host = document.querySelector<HTMLElement>('#app');
  const highlightChanges = questionFlow.step === stage.review && !contacting
    ? rememberReviewFields(host)
    : undefined;
  const advance = surface === 'chat' && !restoring && !questionFlow.edit
    ? prepareChatAdvance(host, id)
    : undefined;
  renderPage(host, {
    surface,
    step: questionFlow.step,
    logo: brandLogo,
    editing: !!questionFlow.edit,
    back: surface !== 'chat' && !!(
      (stageBefore(stage.size, questionFlow.step) && stageBefore(questionFlow.step, stage.receipt)) ||
      questionFlow.edit ||
      (questionFlow.step === stage.size &&
        pageHistory.pages[pageHistory.parentPageId]?.choosingDraft)
    ),
    contacting, callbackReview, caseUrl: editorRequestId ? '?staff' : undefined,
    content: (
      <>
        {callbackReview ? <em className={captionStyle}>작성한 이사 정보</em> : stageBefore(questionFlow.step, stage.receipt) && (
          <em data-progress-only={compactCaption ? '' : undefined} className={compactCaption ? 'sg:sr-only' : captionStyle} aria-live="polite" aria-atomic="true" />
        )}
        <FloorPageContext.Provider value={floorHost}>
          <PlanSelectionContext.Provider value={planSelection}>
            {review ? <>
              <ChatHistory turns={reviewThread(d)} onEdit={rememberReturn} />
              <div data-chat-live="" data-chat-review="" role="region" aria-label="이사 견적서" tabIndex={-1}
                className="sg:min-w-0 sg:focus:outline-none sg:forced-colors:focus:outline-auto">
                {content}
              </div>
            </> : content}
          </PlanSelectionContext.Provider>
        </FloorPageContext.Provider>
        <div className="err sg:my-2 sg:text-error sg:empty:hidden" role="alert" />
      </>
    ),
  });
  if (questionFlow.edit?.captionOffset)
    document.querySelector('main').style.setProperty('--caption-offset', questionFlow.edit.captionOffset + 'px');
  introduceAnswer();
  refreshStorage(document.querySelector('main'), d);
  refreshQuote();
  highlightChanges?.();
  alignDock();
  observeBars();
  syncRequired(document.querySelector('#app'), d);
  advance?.();
  if (top) {
    cancelReveal();
    const turn = document.querySelector<HTMLElement>('[data-chat-question],[data-chat-review]');
    if (turn) positionChatTurn(turn);
    else window.scrollTo({top:0, behavior:'instant'});
  }
}
export { draw };
