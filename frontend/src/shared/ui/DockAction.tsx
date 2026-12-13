import React, { useState } from 'react';
import { createPortal, flushSync } from 'react-dom';

const sources = new WeakMap<Element, (target: Element | null) => void>();
const active = new WeakMap<Element, Element>();

// Keep the command owned by its question even when it is displayed in the sticky footer.
export function DockAction({ command, children }: { command: string; children: React.ReactNode }) {
  const [target, setTarget] = useState<Element | null>(null);
  function register(marker: HTMLTemplateElement | null) {
    if (!marker) return;
    sources.set(marker, setTarget);
    return () => {
      sources.delete(marker);
    };
  }
  return (
    <>
      <template ref={register} data-dock-command={command} />
      {target ? createPortal(children, target) : children}
    </>
  );
}
export function projectAction(slot: Element, marker: Element | null) {
  const prior = active.get(slot);
  if (prior === marker) return;
  flushSync(() => {
    if (prior) sources.get(prior)?.(null);
    if (marker) sources.get(marker)?.(slot);
  });
  if (marker) active.set(slot, marker);
  else active.delete(slot);
}
