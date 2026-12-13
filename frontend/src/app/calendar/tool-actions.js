import { paintTools } from '../tool-panels';
import { toolPanelsState } from '../../features/navigation/model/tool-session';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import { panelLayout } from '../../features/shell/panel-layout';
import { focusPoint } from '../../shared/browser/focus';
import { applyCalendar } from './panel-controller';
import { chooseCalendarMonth, panelControllerState } from '../../features/calendar/model/selection';
function switchCalendarMode({ action }) {
  toolPanelsState.toolValue = action === 'jumpPeriod' ? 'period' : '';
  panelControllerState.choosingMonth = false;
  paintTools();
  panelLayout.scrollArea(toolsDialog).scrollTop = 0;
  focusPoint(toolsDialog.querySelector('[data-tool="' + action + '"]'));
  return;
}
const calendarToolActions = {
  toggleDayRates() {
    panelControllerState.showDayRates = !panelControllerState.showDayRates;
    paintTools();
    focusPoint(toolsDialog.querySelector('[data-tool=toggleDayRates]'));
    return;
  },
  monthOnly({ value }) {
    const input = toolsDialog.querySelector('#periodForm [name=period]');
    input.value = value;
    input.dispatchEvent(
      new Event('input', {
        bubbles: true,
      }),
    );
    return;
  },
  jumpPeriod: switchCalendarMode,
  showCalendar: switchCalendarMode,
  chooseMonth() {
    panelControllerState.choosingMonth = !panelControllerState.choosingMonth;
    paintTools();
    focusPoint(toolsDialog.querySelector('#monthJump input') || toolsDialog.querySelector('[data-tool=chooseMonth]'));
  },
  month({ value }) {
    panelControllerState.choosingMonth = false;
    const [y, m] = panelControllerState.monthKey.split('-').map(Number);
    chooseCalendarMonth(new Date(Date.UTC(y, m - 1 + Number(value), 1)).toISOString().slice(0, 7));
    paintTools();
    focusPoint(
      toolsDialog.querySelector('[data-tool=month][data-value="' + value + '"]:enabled') ||
        toolsDialog.querySelector('.calendar-month'),
    );
    return;
  },
  day({ value }) {
    panelControllerState.choosingMonth = false;
    panelControllerState.calendarChoice = value;
    panelControllerState.monthKey = value.slice(0, 7);
    paintTools();
    const apply = toolsDialog.querySelector('[data-tool=applyDay]');
    focusPoint(apply);
    toolsDialog.querySelector('.date-preview').scrollIntoView({
      block: 'nearest',
    });
    return;
  },
  applyDay({ value }) {
    return applyCalendar(value);
  },
};
export { calendarToolActions };
