// Only the most recently selected screen may replace the current one.
let staffNavigation;
function startStaffNavigation(trigger, message) {
  staffNavigation?.finish();
  const label = trigger?.textContent;
  if (trigger) {
    trigger.setAttribute('aria-live', 'polite');
    trigger.textContent = message;
    trigger.closest('button').setAttribute('aria-disabled', 'true');
  }
  const request = {
    trigger,
    finish() {
      if (staffNavigation !== request) return;
      staffNavigation = undefined;
      if (trigger?.isConnected) {
        trigger.textContent = label;
        if (!trigger.matches('.staff-row-message')) trigger.removeAttribute('aria-live');
        trigger.closest('button').removeAttribute('aria-disabled');
      }
    },
  };
  staffNavigation = request;
  return request;
}
export { staffNavigation, startStaffNavigation };
