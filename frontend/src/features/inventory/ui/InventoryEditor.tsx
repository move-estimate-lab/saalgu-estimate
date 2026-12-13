import { inventoryListSummary } from '../adapter/list-summary';
import { InventoryWork } from './InventoryWork';
import { InventoryIndex } from './InventoryIndex';
import { isHouseholdPacking } from '../../../entities/inventory/model/packing-check';
import { PanelPackingCheck } from './PanelPackingCheck';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import type { ReactNode } from 'react';
import { usePackingPrompt } from '../hooks/useInventoryDraft';
import { PackingSavePrompt, PackingPromptAction } from './PackingSavePrompt';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { CargoNoteField } from '../../../entities/inventory/ui/CargoNoteField';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import type { InventoryMedia } from '../model/types';
import type { InventoryEditorView } from '../model/editor-view';
import { frequentItemHeading, inventoryAction, inventoryHeading, itemRows, quickItems } from './inventory';

interface InventoryEditorProps {
  editor: InventoryEditorView;
  media: InventoryMedia;
  action?: { command: string; label: string; answering?: boolean };
  onChange?: () => void;
  children?: ReactNode;
}

// Only the list with a memo needs extra writing room on a short screen.
// The separate work chooser keeps the same action height for both stops.
const shortMemoFooter = [
  'sg:[@media(max-height:540px)]:pt-1 sg:[@media(max-height:540px)]:pb-[max(var(--space-2),env(safe-area-inset-bottom))]',
  'sg:[@media(max-height:540px)]:[&_[data-inventory-action]>button]:min-h-touch',
].join(' ');

export function InventoryEditor({ editor, media, action, onChange, children }: InventoryEditorProps) {
  const withMemo = editor.cargo !== undefined;
  const inline = editor.surface === 'page';
  const question = usePackingPrompt();
  const confirming = question !== null && !inline;
  const inConsultation = editor.surface === 'consultation';
  const contents = (
    <>
      <div
        data-pinned-heading=""
        className="inventory-heading sg:sticky sg:top-[calc(var(--top-bar,58px)+4px)] sg:in-[dialog]:top-0 sg:z-[2] sg:flex sg:min-h-touch sg:min-w-0 sg:items-center sg:gap-2 sg:bg-surface sg:py-2 sg:-mt-2 sg:[@media(max-height:620px)]:py-1 sg:[@media(max-height:620px)]:-mt-1 sg:[&>.add-item]:flex-none sg:after:absolute sg:after:inset-x-0 sg:after:bottom-0 sg:after:h-px sg:after:bg-divider"
      >
        {inventoryHeading(inline)}
        <LiveRegion>
          <div data-inventory-index="" className="sg:min-w-0 sg:flex-1 sg:empty:hidden">
            <InventoryIndex summary={inventoryListSummary(editor.items)} />
          </div>
        </LiveRegion>
      </div>
      <div data-list-limit="" role="alert" className="sg:my-2 sg:text-note sg:text-error sg:empty:hidden" />
      {frequentItemHeading(inConsultation, inline, media)}
      {quickItems(editor.items, isHouseholdPacking(editor.target))}
      <h3 className="sg:sr-only">비용에 반영할 짐</h3>
      <LiveRegion>
        <div className="inventory-items">{itemRows(editor.items)}</div>
      </LiveRegion>
      {editor.surface !== 'answer' && <InventoryWork items={editor.items} onChange={onChange} />}
      {inline ? children : editor.surface !== 'answer' && <PanelPackingCheck />}
      {withMemo && (
        <div className="inventory-note sg:mt-4 sg:mb-2 sg:[@media(max-height:540px)]:mt-1.5 sg:[@media(max-height:540px)]:mb-0">
          <CargoNoteField surface="list" inventory={editor} />
        </div>
      )}
    </>
  );
  return (
    <section
      data-pinned-region=""
      data-vehicle-only={vehicleOnly(editor.target) || undefined}
      className="sg:group/inventory inventory-main sg:flex sg:min-h-0 sg:flex-auto sg:flex-col"
    >
      {inline ? (
        <div className="inventory-scroll sg:@container/editor">{contents}</div>
      ) : (
        <div className="sg:relative sg:flex sg:min-h-0 sg:flex-1 sg:flex-col">
          <PanelFrame.Body
            className={
              (confirming ? 'sg:invisible ' : '') +
              'inventory-scroll sg:@container/editor sg:flex-1 sg:px-(--panel-gutter) sg:pb-2 sg:[overflow-anchor:none] sg:before:block sg:before:h-3 sg:[@media(max-height:700px)]:before:h-2'
            }
          >
            <div className="sg:contents" inert={confirming}>
              {contents}
            </div>
          </PanelFrame.Body>
          {confirming && (
            <div className="sg:absolute sg:inset-0 sg:overflow-y-auto sg:overscroll-contain sg:bg-surface sg:px-(--panel-gutter) sg:py-4">
              <PackingSavePrompt key={question} field={question} />
            </div>
          )}
        </div>
      )}
      {!inline && (
        <PanelFrame.Footer
          className={
            'inventory-total sg:[@container_editor_(max-height:340px)]:max-h-[75%] sg:[@container_editor_(max-height:340px)]:overflow-y-auto sg:mt-auto sg:min-w-0 sg:flex-none sg:border-t sg:border-divider sg:bg-surface sg:px-(--panel-gutter) sg:pt-2 sg:pb-[max(var(--space-3),env(safe-area-inset-bottom))] ' +
            (withMemo ? shortMemoFooter : '')
          }
        >
          <div>
            <p
              aria-live="polite"
              aria-atomic="true"
              className={
                'sg:m-0 sg:mb-2 sg:grid sg:min-h-[54px] sg:grid-cols-[minmax(0,1fr)_auto] sg:items-baseline sg:content-center sg:gap-x-2 sg:gap-y-[3px] sg:break-keep sg:text-note sg:font-label sg:text-ink ' +
                (withMemo ? 'sg:[@media(max-height:540px)]:mb-1' : '')
              }
            >
              {children}
            </p>
            {inConsultation && (
              <label className="sync-items sg:mb-2 sg:flex sg:items-center sg:gap-2">
                <Checkbox data-sync-items="" defaultChecked={editor.syncItems} />
                작성 중인 견적에도 짐 목록{editor.syncCargo ? '과 메모' : ''} 반영
              </label>
            )}
            {confirming && <PackingPromptAction field={question} />}
            <div hidden={confirming}>
              <LiveRegion>
                <span className="sg:block" data-inventory-action="">
                  {action && inventoryAction(action)}
                </span>
              </LiveRegion>
            </div>
          </div>
        </PanelFrame.Footer>
      )}
    </section>
  );
}
