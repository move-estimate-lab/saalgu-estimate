import { inventoryTurn } from '../../../entities/inventory/model/turns';
const toolPanelsState = {
  toolValue: '',
  inventoryTurn: undefined,
  costReturn: null,
  costTrigger: '',
  previewKey: '',
  vanRateView: 'conditions',
};

let toolPage = '';

function selectTool(page, value, inventoryTurn = undefined) {
  toolPage = page;
  toolPanelsState.inventoryTurn = page === 'inventory' ? inventoryTurn : undefined;
  toolPanelsState.toolValue = value;
}

function setComparisonPath(path) {
  comparisonPath = path;
}

let comparisonPath = null;

export { toolPanelsState, toolPage, comparisonPath, setComparisonPath, selectTool };

export function choosingItemWork() {
  return inventoryTurn(toolPanelsState.inventoryTurn)?.editor === 'work';
}

export function fromComparison() {
  return toolPage === 'inventory' && comparisonPath !== null;
}
