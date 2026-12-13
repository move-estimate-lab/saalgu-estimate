import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import selectCss from '../ui/select-face.css?inline';
import { SelectFace } from '../ui/controls';
import type { SelectPresentation } from '../ui/contracts';
export function mountSelect(shadow: ShadowRoot, onOpen: () => void, field: SelectPresentation) {
  const root = createRoot(shadow);
  const render = (model: SelectPresentation) =>
    flushSync(() =>
      root.render(
        <>
          <style>{selectCss}</style>
          <slot />
          <SelectFace field={model} onOpen={onOpen} />
        </>,
      ),
    );
  render(field);
  return { button: shadow.querySelector('button'), render, dispose: () => root.unmount() };
}
