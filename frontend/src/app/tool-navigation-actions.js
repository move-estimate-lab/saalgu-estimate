import { toolHistory } from './tool-history';
import { closeTools, leaveTools, openTools } from './tool-panels';
export function createNavigationToolActions({ changePendingArea, openSheet }) {
  function openContactShortcut({ action }) {
    return leaveTools(() => {
      closeTools();
      openSheet(action === 'dialMenu' ? 'dial' : 'call');
    });
  }
  return {
    previousPanel: toolHistory.back,
    more() {
      return openTools('more');
    },
    optionalArea() {
      return leaveTools(() => {
        closeTools();
        changePendingArea(true);
      });
    },
    dialMenu: openContactShortcut,
    savedCall: openContactShortcut,
    pauseMenu() {
      return leaveTools(() => {
        closeTools();
        openSheet('exit');
      });
    },
    close() {
      return closeTools();
    },
  };
}
