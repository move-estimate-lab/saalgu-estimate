// A saved turn is both a re-entry point and the continuation after applying.
// Editing an earlier answer must never advance the conversation.
export const inventoryTurns = {
  cargo: { command: 'addChatItems', editor: 'items', reply: { offeredLarge: false, offeredWork: false } },
  largeItemStatus: {
    command: 'returnChatItems',
    editor: 'items',
    reply: { offeredLarge: true, offeredWork: false },
  },
  itemWork: { command: 'chooseWork', editor: 'work', reply: { offeredLarge: true, offeredWork: true } },
  editWork: { command: 'editWork', editor: 'work', reply: null },
} as const;

export type InventoryTurn = keyof typeof inventoryTurns;
export type InventoryReplyTurn = {
  [K in InventoryTurn]: (typeof inventoryTurns)[K]['reply'] extends null ? never : K;
}[InventoryTurn];

export function inventoryTurn(value: unknown) {
  return typeof value === 'string' && Object.hasOwn(inventoryTurns, value)
    ? inventoryTurns[value as InventoryTurn]
    : undefined;
}

export function isInventoryReply(value: unknown): value is InventoryReplyTurn {
  return Boolean(inventoryTurn(value)?.reply);
}
