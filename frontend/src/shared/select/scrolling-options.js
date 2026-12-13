import { renderContent } from '../ui/root';
// Each sheet has its own scroll container. Append only new buttons so that
// scrolling and keyboard focus stay on the same item as the list grows.
let scrollingOptions;
export { scrollingOptions };
export function prepareOptionLists() {
  scrollingOptions = (() => {
    const lists = new WeakMap();
    function append(list, through) {
      const state = lists.get(list);
      if (!state || state.shown >= state.items.length) return;
      const end = Math.min(through ?? state.shown + 16, state.items.length);
      if (end <= state.shown) return;
      renderContent(list, state.items.slice(0, end));
      state.shown = end;
    }
    function reset(list, items) {
      if (!lists.has(list)) {
        list.addEventListener(
          'scroll',
          () => {
            if (list.scrollHeight - list.scrollTop - list.clientHeight <= 100) append(list);
          },
          {
            passive: true,
          },
        );
        list.addEventListener('focusin', (event) => {
          if (event.target === list.lastElementChild) append(list);
        });
        list.addEventListener('keydown', (event) => {
          if (event.key !== 'End' && event.key !== 'Home') return;
          event.preventDefault();
          if (event.key === 'End') append(list, Infinity);
          const target = event.key === 'End' ? list.lastElementChild : list.firstElementChild;
          target?.focus();
        });
      }
      if (!items.length) renderContent(list, null);
      list.scrollTop = 0;
      lists.set(list, {
        items,
        shown: 0,
      });
      append(list);
    }
    function focusSelected(list, selectedIndex = -1) {
      // A saved selection may be beyond the first page of a long list.
      if (selectedIndex >= 0) append(list, selectedIndex + 3);
      const target = list.querySelector('[aria-current=true]') || list.querySelector('button');
      if (!target) return false;
      target.focus({ preventScroll: true });
      const frame = list.getBoundingClientRect();
      const row = target.getBoundingClientRect();
      if (row.bottom > frame.bottom || row.top < frame.top) {
        list.scrollTop += row.top - frame.top - Math.max(0, (frame.height - row.height) / 2);
      }
      return true;
    }
    function capture(list, button) {
      return {
        count: list.children.length,
        index: Array.prototype.indexOf.call(list.children, button),
        top: list.scrollTop,
      };
    }
    function restore(list, position) {
      append(list, position.count);
      list.scrollTop = position.top;
      list.children[position.index]?.focus({
        preventScroll: true,
      });
    }
    return {
      reset,
      focusSelected,
      capture,
      restore,
    };
  })();
}
