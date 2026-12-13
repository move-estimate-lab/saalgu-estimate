import { toolDestination } from '../features/navigation/services/back-route';
const toolHistory = {
  enter(route, view) {
    const state = history.state || {};
    const path = state.tools ? state.toolPath || [] : [];
    const target = toolDestination(path, route);
    if (target.kind === 'current') return true;
    if (target.kind === 'back') {
      history.go(target.distance);
      return false;
    }
    if (path.length)
      history.replaceState(
        {
          ...state,
          toolView: view,
        },
        '',
      );
    history.pushState(
      {
        ...state,
        tools: true,
        toolPath: [...path, route],
        toolView: null,
      },
      '',
    );
    return true;
  },
  back() {
    if (history.state?.toolPath?.length > 1) history.back();
  },
  close() {
    history.go(-Math.max(1, history.state?.toolPath?.length || 0));
  },
};
export { toolHistory };
