import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PostcodeWidget } from '../ui/PostcodeWidget';
import type { LocalResults } from '../adapter/search-results';
import { PlaceSearch } from '../ui/PlaceSearch';
import { directorySearch, postalSearch } from '../query/postal-search';
import { notifySearchHost } from './postal-messages';

const root = createRoot(document.getElementById('box')!);
let generation = 0;
async function open(query: string, focus: boolean) {
  const turn = ++generation;
  const unavailable = () => {
    if (turn !== generation) return;
    root.render(<p role="status" className="sg:m-0 sg:p-4 sg:text-muted">주소 검색에 연결하지 못했어요.</p>);
    notifySearchHost({ lookupUnavailable: true });
  };
  function showPlaces(value: string, results: LocalResults) {
    if (turn !== generation) return;
    flushSync(() =>
      root.render(
        <PlaceSearch
          key={turn + results.provider}
          initial={{ query: value, results }}
          focus={focus}
          onUnavailable={results.provider === 'local' ? activatePostcode : unavailable}
        />,
      ),
    );
    notifySearchHost({ lookupReady: true });
  }
  async function activateDirectory(value: string) {
    if (turn !== generation) return;
    try {
      const results = await directorySearch(value, AbortSignal.timeout(2500));
      showPlaces(value, results);
    } catch {
      unavailable();
    }
  }
  function activatePostcode(value: string) {
    if (turn !== generation) return;
    root.render(<PostcodeWidget query={value} focus={focus} onUnavailable={activateDirectory} />);
  }
  try {
    const mode = await postalSearch(query, 1, AbortSignal.timeout(query ? 7000 : 2000));
    if (mode.provider === 'local') showPlaces(query, mode);
    else activatePostcode(query);
  } catch {
    activatePostcode(query);
  }
}
if (location.hash === '#lookup' && parent !== window) {
  // Escape in the embedded search field cannot reach the native dialog.
  // Let the IME finish a composition without dismissing its owner.
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    if (!event.repeat) notifySearchHost({ closeLookup: true });
  });
  window.addEventListener('message', (event) => {
    if (
      event.source === parent &&
      [location.origin, 'null'].includes(event.origin) &&
      typeof event.data?.query === 'string'
    ) {
      void open(event.data.query, event.data.focusSearch === true);
    }
  });
} else void open('', location.hash !== '#edit');
