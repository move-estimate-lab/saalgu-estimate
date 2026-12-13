import type { ReactNode } from 'react';
import { EstimatePanel, type EstimatePanelModel } from './ui/EstimatePanel';
import { paint, renderContent } from '../../shared/ui/root';
import { scrollArea } from '../../shared/panels/scroll-area';

const revisions = new WeakMap<Element, number>();

// A panel owns one scrollable body. Views opt into a persistent action
// area explicitly. Inline choices stay beside the information they affect.
const panelLayout = {
  mountFrame(dialog: Element, panel: EstimatePanelModel, { preserveFrame = false } = {}) {
    const previous = revisions.get(dialog) || 0;
    const revision = preserveFrame ? previous : previous + 1;
    revisions.set(dialog, revision);
    paint(dialog, <EstimatePanel key={revision} panel={panel} />);
  },
  mount(dialog: Element, content: ReactNode) {
    renderContent(dialog, content);
  },
  scrollArea,
};

export { panelLayout };
