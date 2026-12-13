import React, { Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { LiveRegion, updateRegion } from './LiveRegion';
const roots = new WeakMap<Element, ReturnType<typeof createRoot>>();
export function paint(host: Element, content: React.ReactNode) {
  let root = roots.get(host);
  if (!root) {
    root = createRoot(host);
    roots.set(host, root);
  }
  flushSync(() => root.render(content));
}
export function releasePage(host: Element) {
  const root = roots.get(host);
  if (root) {
    root.unmount();
    roots.delete(host);
  }
}
export const releasePanel = releasePage;
export function renderContent(host: Element, node: React.ReactNode) {
  if (!updateRegion(host, node)) paint(host, node);
}
export function replaceContent(host: Element, node: React.ReactElement<{ children?: React.ReactNode }>) {
  if (!updateRegion(host, singleElement(node), true))
    throw Error('Unregistered view: ' + host.className);
}
function singleElement(node: React.ReactElement<{ children?: React.ReactNode }>): React.ReactElement {
  return node?.type === Fragment || node?.type === LiveRegion
    ? singleElement(
        React.Children.only(node.props.children) as React.ReactElement<{ children?: React.ReactNode }>,
      )
    : node;
}
