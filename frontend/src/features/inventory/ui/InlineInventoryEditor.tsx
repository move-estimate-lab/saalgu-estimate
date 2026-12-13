import type { ReactNode } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { inventoryMedia } from '../controller/presentation';
import { inlineEditorView } from '../model/editor-view';
import type { PhotoSession } from '../photo-session';
import { InventoryEditor } from './InventoryEditor';

export function InlineInventoryEditor({ estimate, photos, children, onChange }: {
  estimate: EstimateForm;
  photos?: PhotoSession;
  onChange?: () => void;
  children?: ReactNode;
}) {
  return <InventoryEditor editor={inlineEditorView(estimate)} media={inventoryMedia(true, photos)} onChange={onChange}>
    {children}
  </InventoryEditor>;
}
