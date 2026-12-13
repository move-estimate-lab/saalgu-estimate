import type { ReactNode } from 'react';
import type { ToolFrame } from '../shared/ui/panel-style';
import { answerSession } from './answer-session';
import { calendarEdit } from './calendar/edit-session';
import { staffSession } from './staff-session';
import { editorRequestId } from '../features/shell/workspace/route';
import { createRef } from 'react';
import { PanelFrame } from '../shared/ui/PanelFrame';
import { shareEstimates } from '../features/library/adapter/share-estimates';
import { EstimateExport } from '../features/library/ui/EstimateExport';
import { vanPreviewKey } from '../features/navigation/services/van-preview';
import { stage } from '../features/navigation/model/stages';
import { costPanel } from '../features/quote/ui/cost-panel';
import { pickupError } from '../entities/schedule/services/storage';
import { servicesState } from '../features/navigation/model/question-state';
import { readLibrary } from '../features/library/read-library';
import { calendarTitle } from '../entities/schedule/model/date-label';
import { calendarPanelMonth } from '../features/calendar/services/month';
import { today } from '../entities/schedule/model/dates';
import { estimate } from '../entities/quote/preview';
import { InventoryPanel } from '../features/inventory/ui/InventoryPanel';
import { inventoryPanelView } from '../features/inventory/adapter/panel-view';
import { inventoryMedia } from '../features/inventory/controller/presentation';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { morePanel } from './ui/EstimateTools';
import { storageScopePanel } from '../features/plan/ui/StoragePacking';
import {
  comparisonTable,
  libraryPanel,
  linkResult,
  restoreNotice,
  shareInfo,
} from '../features/library/ui/library';
import { comparisonPath, toolPanelsState } from '../features/navigation/model/tool-session';
import { comparePanel, invalidStoragePanel } from '../features/quote/ui/Comparisons';
import { d } from '../features/estimate/model/draft';
import { distancePanel } from '../features/distance/ui/DistancePanel';
import { homeCarry, isKnownService, truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { onVanStep } from '../features/navigation/van-navigation';
import { inventoryPanel } from './inventory/panel-session';
import { vanComparisonPanel } from '../features/plan/ui/VanComparison';
import { vanComparisonView } from '../features/plan/van-comparison-view';
import { guidePanel } from '../features/plan/ui/ServiceGuide';
import { calendarPanel } from '../features/calendar/ui/CalendarPanel';
import { calendarMode, panelControllerState } from '../features/calendar/model/selection';
import { choosingItemWork } from '../features/navigation/model/tool-session';
import { reviewingItemWork } from './navigation/current-conversation';
import { workPrompt } from '../entities/inventory/adapter/work-options';
import { savedPlanFor, planSnapshot, savedPlans } from '../features/draft/plan-library';
import { issuedShare } from '../features/library/model/issued-link';
function currentPricePanel() {
  const problem = pickupError(d);
  if (problem) return invalidStoragePanel(problem);
  const viewOnly = Boolean(staffSession.current);
  const quote = viewOnly && d.quote ? d.quote : estimate(d);
  const saved = !editorRequestId && !!savedPlanFor(d, quote);
  return costPanel(d, quote, saved, !editorRequestId, Boolean(editorRequestId));
}

function currentComparison(path = '', previewVan = false) {
  return comparePanel(answerSession.scope?.data ?? d, {
    path,
    choosingService: Boolean(answerSession.scope) || servicesState.choosingService,
    previewVan: !path && previewVan,
    previewKey: toolPanelsState.previewKey,
    offerUndecided:
      !path &&
      (!!answerSession.scope || (questionFlow.step === stage.plan && (!d.type || servicesState.choosingService))),
  });
}

type PanelVisit = {
  value: string;
  cameFromComparison: boolean;
  pendingItems?: import('../features/inventory/model/editor').PendingInventory;
  view?: { previewKey?: string; vanRateView?: string; showAllRates?: boolean };
};
type ToolPanel = {
  title: string;
  render: () => ReactNode;
  frame?: ToolFrame | (() => ToolFrame);
  enter?: (visit: PanelVisit) => void;
  leave?: () => void;
};

// Composition root for the quote-tools dialog. The ID serves history, title and renderer.
const estimateToolPanels = {
  more: {
    frame: 'menu',
    title: '더보기',
    render: () => (
      <PanelFrame.ToolBody>
        {morePanel({
          hasEstimate: !!d.size,
          addressEntry: !!document.querySelector('.address-search-trigger'),
          destination: questionFlow.step === stage.destination,
          savedCall: questionFlow.step === stage.review && !!consultationDraft.session?.data,
        })}
      </PanelFrame.ToolBody>
    ),
  },
  exportQuote: {
    title: '견적 공유',
    render: () => {
      const id = toolPanelsState.toolValue;
      const choices = shareEstimates(d.size ? planSnapshot(d, estimate(d)) : null, savedPlans());
      const initial = id ? choices.find((choice) => choice.id === id) : choices[0];
      if (!initial)
        return (
          <PanelFrame.ToolBody>
            <p>저장한 견적을 찾을 수 없어요.</p>
          </PanelFrame.ToolBody>
        );
      const footer = createRef<HTMLDivElement>();
      return (
        <>
          <PanelFrame.ToolBody>
            <EstimateExport choices={choices} initial={initial} footer={footer} />
          </PanelFrame.ToolBody>
          <PanelFrame.Footer>
            <div ref={footer} className="export-share-actions" />
          </PanelFrame.Footer>
        </>
      );
    },
  },
  storageScope: {
    title: '보관 추가',
    render: () => <PanelFrame.ToolBody>{storageScopePanel(d)}</PanelFrame.ToolBody>,
  },
  confirmRestore: {
    title: '저장한 견적 불러오기',
    render: () => restoreNotice(toolPanelsState.toolValue),
  },
  quote: {
    title: '비용 상세',
    render: () => <PanelFrame.ToolBody>{currentPricePanel()}</PanelFrame.ToolBody>,
  },
  distance: {
    title: '이동 거리',
    render: () => (
      <PanelFrame.ToolBody>{distancePanel(d, !!document.querySelector('.route-panel'))}</PanelFrame.ToolBody>
    ),
  },
  compare: {
    frame: () =>
      d.size === truck && toolPanelsState.vanRateView === 'conditions' && !vanPreviewKey(toolPanelsState.toolValue)
        ? 'anchored-list'
        : 'anchored',
    title: '이사 방식별 비용',
    enter({ value, cameFromComparison, view }) {
      if (view) {
        toolPanelsState.previewKey = view.previewKey || '';
        toolPanelsState.vanRateView = view.vanRateView ?? (view.showAllRates ? 'rates' : 'conditions');
      } else if (!cameFromComparison && vanPreviewKey(value)) {
        toolPanelsState.previewKey = vanPreviewKey(value);
        toolPanelsState.vanRateView = 'conditions';
      } else if (!cameFromComparison) {
        toolPanelsState.previewKey = '';
        const rates =
          value ||
          onVanStep('origin', 'destination') ||
          (isKnownService(d.type) && !homeCarry(d) && !vehicleOnly(d));
        toolPanelsState.vanRateView = rates ? 'rates' : 'conditions';
      }
    },
    render: () =>
      d.size === truck && toolPanelsState.vanRateView === 'conditions'
        ? vanComparisonPanel(
            vanComparisonView(d, {
              key: toolPanelsState.previewKey,
              path: toolPanelsState.toolValue,
              inJourney: onVanStep(),
            }),
          )
        : currentComparison(toolPanelsState.toolValue, true),
  },
  guide: {
    frame: 'anchored',
    title: '이사 방식 찾기',
    render: () => guidePanel(toolPanelsState.toolValue, answerSession.scope?.data ?? d),
  },
  roles: {
    title: '서비스별 역할',
    render: () => currentComparison(),
  },
  calendar: {
    frame: 'anchored-calendar',
    get title() {
      return calendarTitle(calendarEdit.current?.data, panelControllerState.field);
    },
    enter: ({ value }) => calendarEdit.open(value),
    leave: () => calendarEdit.close(),
    render: () => {
      const selection = panelControllerState;
      const session = calendarEdit.current;
      if (!session) return null;
      const { data } = session;
      const mode = calendarMode(data, toolPanelsState.toolValue);
      const calendar = calendarPanelMonth(data, selection, mode, today(), estimate);
      return calendarPanel(data, selection.monthKey, selection, mode, calendar);
    },
  },
  inventory: {
    frame: () => (choosingItemWork() ? 'fit' : 'editor'),
    get title() {
      return choosingItemWork()
        ? workPrompt(
            answerSession.scope?.data ?? d,
            toolPanelsState.inventoryTurn === 'editWork' || reviewingItemWork(),
          ).title
        : '짐 목록';
    },
    enter: ({ pendingItems }) => {
      const inCall = questionFlow.sheet === 'call';
      inventoryPanel.enter({
        target: inCall ? consultationDraft.data : (answerSession.scope?.data ?? d),
        mirror: inCall ? d : undefined,
        resumed: pendingItems,
      });
    },
    leave: inventoryPanel.leave,
    render: () => {
      const draft = inventoryPanel.current;
      if (!draft) return null;
      const view = inventoryPanelView(draft, {
        inCall: questionFlow.sheet === 'call',
        turn: toolPanelsState.inventoryTurn,
        revisiting: reviewingItemWork(),
        comparison: {
          comparing: comparisonPath !== null,
          allRates: toolPanelsState.vanRateView !== 'conditions',
          option: toolPanelsState.previewKey,
          service: toolPanelsState.toolValue,
        },
      });
      return (
        <InventoryPanel
          draft={draft}
          view={view}
          media={inventoryMedia(false, draft.photos)}
          visit={inventoryPanel.workVisit}
        />
      );
    },
  },
  library: {
    title: '견적 저장함',
    render: () => libraryPanel(d, readLibrary(d)),
  },
  side: {
    title: '조건 비교',
    render() {
      const saved = savedPlans().find((plan) => plan.id === toolPanelsState.toolValue);
      return saved ? comparisonTable(d, saved, estimate(d)) : libraryPanel(d, readLibrary(d));
    },
  },
  makeLink: {
    title: '공유 범위',
    render: () => shareInfo(toolPanelsState.toolValue),
  },
  link: {
    title: '공유 링크',
    render: () => linkResult(issuedShare.lastLink),
  },
} satisfies Record<string, ToolPanel>;
export { estimateToolPanels };
