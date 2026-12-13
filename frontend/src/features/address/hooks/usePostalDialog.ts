import { createIdentifier } from '../../../shared/browser/identifier';
import { useEffect, useRef, useState } from 'react';
import { postalSelection, type PostalSelection } from '../adapter/postal-selection';

export function usePostalDialog({ query, onSelect, onManual }: {
  query: string;
  onSelect: (place: PostalSelection) => void;
  onManual: () => void;
}) {
  const [unavailable, setUnavailable] = useState(false);
  const manual = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const historyEntry = useRef<string | null>(null);
  const closing = useRef(false);

  function close() {
    if (!dialog.current?.open || closing.current) return;
    if (historyEntry.current && history.state?.postalLookup === historyEntry.current) {
      closing.current = true;
      history.back();
    } else {
      dialog.current.close();
      historyEntry.current = null;
    }
  }

  useEffect(() => {
    function back(event: PopStateEvent) {
      const sheet = dialog.current;
      if (!sheet || !historyEntry.current) return;
      closing.current = false;
      if (event.state?.postalLookup === historyEntry.current) {
        if (!sheet.open) sheet.showModal();
      } else if (sheet.open) {
        sheet.close();
        if (manual.current) {
          manual.current = false;
          onManual();
        }
      }
    }
    window.addEventListener('popstate', back, true);
    return () => window.removeEventListener('popstate', back, true);
  }, [onManual]);

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        !dialog.current?.open ||
        event.origin !== location.origin ||
        event.source !== frame.current?.contentWindow
      )
        return;
      if (event.data?.closeLookup === true) return close();
      if (event.data?.manualEntry === true) {
        manual.current = true;
        return close();
      }
      if (event.data?.lookupUnavailable) {
        setUnavailable(true);
        return;
      }
      if (event.data?.lookupReady) setUnavailable(false);
      const place = postalSelection(event.data);
      if (!closing.current && place) {
        onSelect(place);
        close();
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onSelect]);
  return {
    dialog,
    frame,
    unavailable,
    switchToManual() {
      manual.current = true;
      close();
    },
    open() {
      if (!dialog.current || !frame.current || dialog.current.open) return;
      setUnavailable(false);
      historyEntry.current = createIdentifier();
      history.pushState({ ...history.state, postalLookup: historyEntry.current }, '');
      dialog.current.showModal();
      frame.current.contentWindow?.location.replace('/search.html#lookup');
    },
    close,
    start() {
      frame.current?.contentWindow?.postMessage({ query, focusSearch: true }, location.origin);
    },
  };
}
