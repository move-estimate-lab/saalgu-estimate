import { useEffect, useRef } from 'react';
import { renderPostcode } from '../providers/postcode-widget';
import { notifySearchHost } from '../media/postal-messages';

export function PostcodeWidget({ query, focus, onUnavailable }: {
  query: string;
  focus: boolean;
  onUnavailable: (query: string) => void;
}) {
  const widget = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = widget.current;
    if (!host) return;
    let current = true;
    renderPostcode(host, query, focus, (message) => {
      if (current) notifySearchHost(message);
    }).catch(() => {
      if (current) onUnavailable(query);
    });
    return () => {
      current = false;
      host.replaceChildren();
    };
  }, [query, focus, onUnavailable]);
  return (
    <div className="sg:box-border sg:h-full sg:px-3 sg:pt-3 sg:pb-2 sg:md:px-4" ref={widget} />
  );
}
