export interface InventoryMedia {
  pictures: string[];
  canAttach: boolean;
  message: string;
  working: boolean;
  retry: boolean;
  expanded: boolean;
}

export interface InventorySelection {
  specification: string;
  sizeOnly?: string;
  sizeUnspecified?: boolean;
}
