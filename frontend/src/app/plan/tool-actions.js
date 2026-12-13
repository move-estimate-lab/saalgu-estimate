import { vanPreviewPath } from '../../features/navigation/services/van-preview';
import { d } from '../../features/estimate/model/draft';
import { applyComparedScope } from '../../features/plan/services/service-choice';
import { openTools, paintTools } from '../tool-panels';
import { toolPage, toolPanelsState } from '../../features/navigation/model/tool-session';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import { panelLayout } from '../../features/shell/panel-layout';
import { focusPoint } from '../../shared/browser/focus';
import { applyPlanChoice } from './apply';
import { selectStorageScope } from '../../entities/plan/model/conditions';
import { questionFlow } from '../../features/navigation/model/question-flow';
function showVanRates({ action, value }) {
  if (action === 'previewVan') {
    if (toolPanelsState.vanRateView === 'rates')
      return openTools('compare', vanPreviewPath(value));
    toolPanelsState.previewKey = value;
    if (toolPanelsState.vanRateView === 'conditions')
      return paintTools({ preserveFrame: true });
  }
  toolPanelsState.vanRateView = action === 'allRates' ? 'ratesFromConditions' : 'conditions';
  paintTools();
  panelLayout.scrollArea(toolsDialog).scrollTop = 0;
  const selected = toolsDialog.querySelector('.match-choices [aria-pressed=true]');
  focusPoint(selected || toolsDialog.querySelector('#quoteToolsTitle'));
}
const planToolActions = {
  allVanRates() {
    openTools('compare');
    toolPanelsState.vanRateView = 'rates';
    paintTools();
    focusPoint(toolsDialog.querySelector('#quoteToolsTitle'));
    return;
  },
  findService() {
    return openTools('guide', 'start');
  },
  previewVan: showVanRates,
  allRates: showVanRates,
  matchVan: showVanRates,
  chooseStorageScope({ value }) {
    return applyPlanChoice('보관이사', (data) => selectStorageScope(data, value));
  },
  applyService({ value, button }) {
    const source = toolPage === 'guide' ? 'guide' : 'choice';
    return applyPlanChoice(value, (x) => {
      const answeredHelp = applyComparedScope(x, {
        type: value,
        help: button?.dataset.help,
        staff: button?.dataset.staff,
        source,
      });
      if (answeredHelp && x === d) questionFlow.choosingHelp = false;
    });
  },
};
export { planToolActions };
