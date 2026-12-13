import { customerPhotoSession } from '../features/inventory/customer-photos';
import { RouteStopEditor } from '../features/address/ui/RouteStopEditor';
import type { QuestionView } from '../features/conversation/adapter/question-view';
import { chatEstimateQuestion } from './chat-estimate';
import { InventoryTurn } from '../features/inventory/ui/InventoryTurn';
import { editorRequestId } from '../features/shell/workspace/route';
import { CaseWorkspace } from '../features/staff/ui/CaseWorkspace';
import { staffSession } from './staff-session';
import { pageHistory } from '../features/navigation/model/history-state';
import { routeMaps } from './route-maps';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { reusableContact } from '../features/consultation/consultation-draft';
import { HomeLoginOption } from '../features/account/ui/HomeLoginOption';
import { stage, type EstimateStage } from '../features/navigation/model/stages';
import { d } from '../features/estimate/model/draft';
import { currentHomeEstimate } from '../features/plan/home';
import { HomeSizeQuestion } from '../features/plan/ui/HomeSizeQuestion';
import { currentPlanView } from '../features/plan/current-question';
import { plan } from '../features/plan/ui/services';
import { currentStopView } from '../features/address/current-phase';
import { place } from '../features/address/ui/AddressQuestion';
import { showingTrip } from '../features/navigation/current-trip';
import { contact } from './ui/ContactQuestion';
import { SavedEstimatesEntry } from '../features/library/ui/SavedEstimatesEntry';
import { SaveEstimate } from '../features/library/ui/SaveEstimate';
import { ReviewAnswers } from '../features/review/ui/ReviewAnswers';
import { success } from '../features/receipt/controller/receipt';
import { onVanStep } from '../features/navigation/van-navigation';
import { questionFlow } from '../features/navigation/model/question-flow';
import { travelExtras } from './plan/travel-extras';
function sizeQuestion() {
  return <HomeSizeQuestion estimate={d} entry={currentHomeEstimate()}>
    {!editorRequestId && (
      <HomeLoginOption>
        <SavedEstimatesEntry>
          <span>연락처 없이 예상 비용을 볼 수 있어요.</span>
        </SavedEstimatesEntry>
      </HomeLoginOption>
    )}
  </HomeSizeQuestion>;
}

// Stage numbers are stored in draft history. Keep their meaning for existing estimates.
const estimatePages = {
  [stage.size]: sizeQuestion,
  [stage.plan]: () => plan(currentPlanView()),
  [stage.origin]: () => place(currentStopView(0)),
  [stage.destination]: () => (showingTrip() ? '' : place(currentStopView(1))),
  [stage.legacyContact]: contact,
  [stage.packingInventory]: () => <InventoryTurn estimate={d} />,
  [stage.review]: () =>
    staffSession.current ? (
      <CaseWorkspace key={staffSession.current.header.owner.id} session={staffSession.current} maps={routeMaps} />
    ) : (
      <ReviewAnswers estimate={d} page={{
        routeMaps,
        fromCallback: pageHistory.pages[pageHistory.parentPageId]?.overlay === 'call',
        contacting: questionFlow.contacting,
        canReuseContact: Boolean(Object.keys(reusableContact(d, consultationDraft.session)).length),
        media: customerPhotoSession,
      }}>
        <SaveEstimate estimate={d} />
      </ReviewAnswers>
    ),
  [stage.receipt]: success,
} satisfies Record<EstimateStage, () => React.ReactNode>;
function EstimateQuestions({ thread }: { thread?: QuestionView }) {
  const stop = questionFlow.edit?.routeStop;
  if (stop === 0 || stop === 1) return <RouteStopEditor estimate={d} index={stop} />;
  const screen = estimatePages[questionFlow.step];
  if (thread) {
    return <>
      {chatEstimateQuestion(thread, screen)}
      {!onVanStep() && travelExtras()}
    </>;
  }
  return <>{travelExtras()}{screen()}</>;
}
export { EstimateQuestions };
