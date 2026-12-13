import { manualDistance } from '../../features/distance/services/estimate-distance';
import { closeTools, leaveTools, openTools, paintTools } from '../tool-panels';
import { toolPage, toolPanelsState } from '../../features/navigation/model/tool-session';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import { focusPoint } from '../../shared/browser/focus';
import { followQuestion } from '../../features/navigation/controller/follow-question';
import { d } from '../../features/estimate/model/draft';
import { refreshPreview } from '../../features/consultation/refresh';
import { save } from '../persist-estimate';
import { panelLayout } from '../../features/shell/panel-layout';
function applyManualDistance(values) {
  d.distance = manualDistance(d, values.get('km'));
  refreshPreview();
  save();
  if (toolPage === 'distance' && !document.querySelector('.review-pricing')) {
    toolPanelsState.costReturn = null;
    return openTools('quote');
  }
  if (toolPage === 'distance') {
    leaveTools(() => {
      closeTools();
      followQuestion(document.querySelector('.review-pricing'));
    });
    return;
  }
  paintTools();
  panelLayout.scrollArea(toolsDialog).scrollTop = 0;
  focusPoint(toolsDialog.querySelector('#quoteToolsTitle'));
}
export { applyManualDistance };
