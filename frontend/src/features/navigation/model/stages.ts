// Order is the journey. IDs are permanent wire values used by history, sharing and edit buttons.
// Completion rules for these IDs belong to the question-completion service.
const definitions = [
  { name: 'size', id: 0, kind: 'question' },
  { name: 'plan', id: 1, kind: 'question' },
  {
    name: 'origin',
    id: 2,
    kind: 'question',
    stop: 0,
  },
  {
    name: 'destination',
    id: 3,
    kind: 'question',
    stop: 1,
  },
  { name: 'legacyContact', id: 4, kind: 'legacy' },
  { name: 'packingInventory', id: 7, kind: 'optional' },
  { name: 'review', id: 5, kind: 'review' },
  { name: 'receipt', id: 6, kind: 'receipt' },
] as const;

type Definition = (typeof definitions)[number];
export type EstimateStage = Definition['id'];
export const stage = Object.fromEntries(definitions.map((entry) => [entry.name, entry.id])) as {
  [D in Definition as D['name']]: D['id'];
};

const positions = new Map<number, number>(definitions.map((entry, index) => [entry.id, index]));
const stopStages = definitions.filter((entry) => 'stop' in entry);
export const answerStages = definitions
  .filter((entry) => entry.kind === 'question')
  .map((entry) => entry.id);
const questions: readonly EstimateStage[] = definitions
  .filter((entry) => entry.kind === 'question' || entry.kind === 'review')
  .map((entry) => entry.id);

export function stageBefore(left: number, right: number) {
  const a = positions.get(left);
  const b = positions.get(right);
  return a !== undefined && b !== undefined && a < b;
}

export function storedStage(value: unknown): EstimateStage | undefined {
  const entry = definitions.find((entry) => entry.id === value);
  return entry?.kind === 'legacy' ? stage.review : entry?.id;
}

export function nextQuestion(current: EstimateStage, withInventory = false) {
  if (current === stage.destination && withInventory) return stage.packingInventory;
  if (current === stage.packingInventory) return stage.review;
  if (current === stage.legacyContact) return stage.review;
  const index = questions.indexOf(current);
  return index >= 0 ? questions[index + 1] : undefined;
}

export function previousQuestion(current: EstimateStage, withInventory = false) {
  if (current === stage.review && withInventory) return stage.packingInventory;
  if (current === stage.packingInventory) return stage.destination;
  const index = questions.indexOf(current === stage.legacyContact ? stage.review : current);
  return index > 0 ? questions[index - 1] : undefined;
}

export function resumableQuestion(saved: unknown, firstIncomplete: EstimateStage, withInventory = false) {
  const candidate = storedStage(saved);
  if (candidate === stage.packingInventory && withInventory && firstIncomplete === stage.review) return candidate;
  if (candidate === undefined || candidate === stage.size || !questions.includes(candidate))
    return firstIncomplete;
  return stageBefore(firstIncomplete, candidate) ? firstIncomplete : candidate;
}

export function stopForStage(current: number) {
  return stopStages.find((entry) => entry.id === current)?.stop;
}

export function stageForStop(index: number) {
  const entry = stopStages.find((entry) => entry.stop === index);
  if (!entry) throw RangeError('Unknown estimate stop: ' + index);
  return entry.id;
}

export function editCommand(id: EstimateStage) {
  return 'edit' + id;
}
const editable = definitions.filter((entry) => entry.kind === 'question' || entry.kind === 'legacy');
export const stageEditCommands = editable.map((entry) => editCommand(entry.id));
export function editStage(command: string) {
  return editable.find((entry) => editCommand(entry.id) === command)?.id;
}
