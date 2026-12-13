import { useLayoutEffect, useRef } from 'react';
import { highlightUpdate } from './highlight-update';

export function UpdatedValue({ children }: { children: string }) {
  const host = useRef<HTMLSpanElement>(null);
  const previous = useRef(children);
  useLayoutEffect(() => {
    if (previous.current !== children) highlightUpdate(host.current, 'value');
    previous.current = children;
  }, [children]);
  return <span ref={host}>{children}</span>;
}
