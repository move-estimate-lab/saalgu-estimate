import React, { cloneElement, useState } from 'react';
import { flushSync } from 'react-dom';

// A controller can refresh one region while React keeps surrounding form fields mounted.
type HostNode = React.ReactElement<{ children?: React.ReactNode; ref?: React.Ref<Element> }>;
const regions = new WeakMap<Element, (node: React.ReactNode, replace: boolean) => void>();
export function LiveRegion({ children }: { children: HostNode }) {
  const [update, setUpdate] = useState<{ element: HostNode } | null>(null);
  const current = update?.element ?? children;
  function attach(host: Element | null) {
    if (!host) return;
    regions.set(host, (next, replace) =>
      setUpdate({
        element:
          replace && React.isValidElement<HostNode['props']>(next)
            ? next
            : cloneElement(current, {}, next),
      }),
    );
    return () => {
      regions.delete(host);
    };
  }
  return cloneElement(current, { ref: attach });
}
export function updateRegion(host: Element, node: React.ReactNode, replace = false) {
  const update = regions.get(host);
  if (!update) return false;
  flushSync(() => update(node, replace));
  return true;
}
