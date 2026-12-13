import { truck } from '@move-estimate-lab/quote-domain';
import { currentChatTurn } from '../navigation/current-conversation';
import { routeInQuestion } from '../../features/conversation/adapter/question-view';
import { progressSummary } from '../../features/quote/adapter/progress-summary';
import { ProgressSummaryCard } from '../../features/quote/ui/ProgressSummaryCard';
import { pageHistory } from '../../features/navigation/model/history-state';
import { reviewPreview } from './review-preview';
import { staffSession } from '../staff-session';
import { stage } from '../../features/navigation/model/stages';
import { currentDockView } from './dock-view';
import { specialPage, editorRequestId } from '../../features/shell/workspace/route';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { draftResume } from '../../features/draft/resume-state';
import { quotePreviews } from '../../entities/quote/preview';
import { renderContent, replaceContent } from '../../shared/ui/root';
import { ConversationJump } from '../../features/conversation/ui/ConversationJump';
import { PriceDock } from '../../features/quote/ui/PriceDock';
import { updatePriceNotice } from '../../features/quote/controller/price-notice';
import { reviewAction, scheduleStepHint } from '../navigation/dock';
import { reviewQuote } from '../../features/review/ui/QuoteSummary';
import { refreshRoutePreview } from '../../features/address/controller/route-map';
import { inventoryCaption } from '../../entities/inventory/model/summary';
function refreshQuote() {
  if (staffSession.current) {
    // Staff see the original or revised server quote for this case, never today's preview.
    refreshRoutePreview(d);
    return;
  }
  if (specialPage && !editorRequestId) return;
  const pricing = document.querySelector('.review-pricing');
  const unavailable = Boolean(document.querySelector('#app main [data-count-index]:invalid'));
  const quote =
    !unavailable && d.size && !draftResume.paused && questionFlow.step !== stage.receipt
      ? quotePreviews.observe('page', d, refreshQuote)
      : null;
  const preview = quote ? quotePreviews.status('page') : 'ready';
  const status = preview === 'failed' && location.protocol === 'file:' ? 'offline' : preview;
  const display = quote && pricing && questionFlow.step === stage.review
    ? reviewPreview({
        page: questionFlow.sheet ? pageHistory.parentPageId : pageHistory.id,
        estimate: d,
        quote,
        status,
      })
    : quote;
  const summary = document.querySelector<HTMLElement>('#estimateSummary');
  if (summary) {
    const model = progressSummary(d, quote, {
      reviewing: questionFlow.step === stage.review,
      routeInQuestion: routeInQuestion({ id: currentChatTurn(), van: d.size === truck }),
    });
    renderContent(summary, <ProgressSummaryCard summary={model} estimate={d} />);
  }
  const mount = document.querySelector<HTMLElement>('#estimateDock');
  if (mount) {
    const view = currentDockView(display);
    const history = document.querySelector('#chat-past') ? <ConversationJump /> : null;
    renderContent(
      mount,
      view ? (
        <PriceDock unavailable={unavailable} status={status} view={view} readOnly={Boolean(editorRequestId)}>
          {history}
        </PriceDock>
      ) : (
        history && (
          <div className="sg:sticky sg:bottom-0 sg:z-4 sg:bg-surface sg:px-4 sg:py-2 sg:empty:hidden">
            {history}
          </div>
        )
      ),
    );
  }
  updatePriceNotice(status === 'failed' || status === 'offline' ? null : display);
  reviewAction();
  if (pricing && quote && questionFlow.step === stage.review) {
    replaceContent(pricing, reviewQuote(d, display, { status }));
  }
  refreshRoutePreview(d);
  scheduleStepHint();
  if (document.querySelector('#itemSummary'))
    document.querySelector('#itemSummary').textContent = inventoryCaption(d) || '옮길 짐 추가';
}
export { refreshQuote };
