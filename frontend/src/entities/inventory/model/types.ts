import type {EstimateConditions} from '@move-estimate-lab/quote-domain/estimate-record';
export type {InventoryItem} from '@move-estimate-lab/quote-domain/estimate-record';

export type InventoryTarget = Pick<EstimateConditions,
  'size' | 'type' | 'storagePacking' | 'cargo' | 'inventory' | 'inventoryDeferred' | 'largeItemStatus' | 'looseItemStatus' | 'looseBoxCount' | 'looseBreakdown'
>;
