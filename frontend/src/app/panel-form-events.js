import { paintTools } from './tool-panels';
import { toolsDialog } from '../features/shell/workspace/tool-host';
import { applyManualDistance } from './distance/apply';
import { showDistanceValidity } from '../features/distance/form';
import { applyCalendar } from './calendar/panel-controller';
import { chooseCalendarMonth, panelControllerState } from '../features/calendar/model/selection';
import { focusPoint } from '../shared/browser/focus';
export function initializePanelFormEvents() {
  toolsDialog.addEventListener('input', (e) => {
    if (e.target.matches('#kmForm input[aria-invalid]')) showDistanceValidity(e.target);
    e.stopPropagation();
    if (e.target.matches('[name=period]')) {
      panelControllerState.calendarPeriod = e.target.value;
      toolsDialog
        .querySelectorAll('[data-tool=monthOnly]')
        .forEach((choice) =>
          choice.setAttribute(
            'aria-pressed',
            String(choice.dataset.value === panelControllerState.calendarPeriod),
          ),
        );
    }
  });
  toolsDialog.addEventListener('change', (e) => e.stopPropagation());
  toolsDialog.addEventListener('submit', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const values = new FormData(e.target);
    if (e.target.id === 'monthJump') {
      const month = values.get('year') + '-' + String(values.get('month')).padStart(2,'0');
      chooseCalendarMonth(month);
      paintTools();
      focusPoint(toolsDialog.querySelector('[data-tool=chooseMonth]'));
      return;
    }
    if (e.target.id === 'periodForm')
      applyCalendar('', String(values.get('period')).trim());
    if (e.target.id === 'kmForm') applyManualDistance(values);
  });
}
