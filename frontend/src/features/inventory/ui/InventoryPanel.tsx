import { useRef } from 'react';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
import type { InventoryDraft, WorkVisit } from '../model/editor';
import type { InventoryMedia } from '../model/types';
import type { InventoryPanelView } from '../adapter/panel-view';
import { InventoryDraftContext } from '../hooks/useInventoryDraft';
import { InventoryWork } from './InventoryWork';
import { InventoryQuote } from './InventoryQuote';
import { InventoryEditor } from './InventoryEditor';
import { InventoryWorkAction } from './InventoryWorkAction';

interface Props {
  draft: InventoryDraft;
  view: InventoryPanelView;
  media: InventoryMedia;
  visit?: WorkVisit;
}

export function InventoryPanel({ draft, view, media, visit }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const costs = <InventoryQuote target={view.priceTarget} mode={view.mode} />;
  return (
    <InventoryDraftContext.Provider value={draft}>
      {view.mode === 'work' ? (
        <>
          <PanelFrame.ToolBody>
            <InventoryWork ref={listRef} expanded items={view.workItems} />
          </PanelFrame.ToolBody>
          <PanelFrame.Footer className="sg:[@media(max-height:540px)]:flex! sg:[@media(max-height:540px)]:flex-wrap sg:[@media(max-height:540px)]:items-center sg:[@media(max-height:540px)]:gap-x-3! sg:[@media(max-height:540px)]:[&>button]:flex-[1_1_11rem] sg:[@media(max-height:540px)]:py-2!">
            <div className="sg:grid sg:grid-cols-[1fr_auto] sg:items-baseline sg:gap-x-2 sg:text-note sg:[@media(max-height:540px)]:hidden">
              {costs}
            </div>
            <span className="sg:hidden sg:text-note sg:font-action sg:text-muted sg:[@media(max-height:540px)]:block">
              작업비 별도
            </span>
            <InventoryWorkAction items={view.workItems} action={view.action} listRef={listRef} visit={visit} />
          </PanelFrame.Footer>
        </>
      ) : (
        <PanelFrame.ToolBody>
          <InventoryEditor editor={view.editor} media={media} action={view.action}>
            {costs}
          </InventoryEditor>
        </PanelFrame.ToolBody>
      )}
    </InventoryDraftContext.Provider>
  );
}
