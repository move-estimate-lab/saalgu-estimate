import type schema from './estimate-fields.json';

export const stopNumbers: readonly [0, 1];
export type StopNumber = typeof stopNumbers[number];
type StopFields<K extends string, T> = Partial<Record<`${K}${StopNumber}`, T>>;

type Fields = typeof schema;
type Item = Fields['item'];
type Plan = Fields['plan'];
type Stop = Fields['stop'];
export type InventoryItem = { name: string; count: number } &
  Partial<Record<keyof Item['text'], string>> &
  Partial<Record<keyof Item['flag'], boolean>> &
  Partial<Record<keyof Item['answer'], 'none' | 'unsure'>>;

export type LooseBreakdown = Partial<Record<keyof Fields['nested']['looseBreakdown'], number>>;
export function looseLoad(detail: LooseBreakdown): { status: string; count?: number };
export type EstimateConditions =
  Partial<Record<keyof Plan['text'], string>> &
  Partial<Record<keyof Plan['flag'], boolean>> &
  Partial<Record<keyof Plan['positiveInteger'], number>> &
  StopFields<keyof Stop['text'], string> &
  StopFields<keyof Stop['flag'], boolean> &
  StopFields<keyof Stop['object'], Record<string,unknown>> & {
    looseBreakdown?: LooseBreakdown;
    inventory?: InventoryItem[];
    requests?: string[];
    distance?: {from:string; to:string; km:number; regional?:boolean; source?:string};
  };

export type StopChoiceField = keyof Fields['stopChoices'] & keyof Stop['text'];
export type StopChoiceIntent = 'ask' | 'edit';
export type StopChoiceAnswer = {
  index: StopNumber; field: StopChoiceField; value: string; intent?: StopChoiceIntent;
};
export const stopChoices: {
  readonly fields: readonly StopChoiceField[];
  options(field: StopChoiceField): readonly string[];
  undecided(field: StopChoiceField, value: string): boolean;
  review(data: EstimateConditions, index: StopNumber, field: StopChoiceField): {
    subject: StopChoiceField | 'helperCount'; status: 'missing' | 'unknown';
  } | undefined;
  available(data: EstimateConditions, index: StopNumber, field: StopChoiceField, intent?: StopChoiceIntent): boolean;
  answer(data: EstimateConditions, index: StopNumber, field: StopChoiceField): string | undefined;
  choose(data: EstimateConditions, answer: StopChoiceAnswer): boolean;
  next(data: EstimateConditions, index: StopNumber, after?: StopChoiceField): StopChoiceField | undefined;
};

export const estimateKeys: readonly (keyof EstimateConditions)[];
export function estimateConditions(record: object): EstimateConditions;
export function prepareEstimate<T extends EstimateConditions>(record: T): T;
export function needsPickupTime(record: EstimateConditions & {time?:string}): boolean;
export const estimateLimits: Readonly<{
  text: number; request: number; pickupTime: number; deliveryTime: number;
  inventory: Readonly<{maxItems:number; minCount:number; maxCount:number; name:number; detail:number}>;
}>;
export type LiftRestriction = 'absent' | 'restricted';
export const buildingAccess: {
  restriction(data: EstimateConditions, index: StopNumber): LiftRestriction | undefined;
  clearRestriction(data: EstimateConditions, index: StopNumber): void;
  record(data: EstimateConditions, index: StopNumber, field: 'lift' | 'use', value: string): void;
  updateSource(data: EstimateConditions, index: StopNumber): void;
};
export const locationKeys: readonly string[];
export function addressKeys(record: EstimateConditions): readonly string[];
export function clearPlace(record: EstimateConditions, index: StopNumber): void;
export function replaceStreet(record: EstimateConditions, index: StopNumber, value: string, verified?: boolean, site?: Record<string, unknown>): boolean;
export function setManualFloor(record: EstimateConditions, index: StopNumber, value: string, unknown?: boolean): void;
export function setTransportMethod(record: EstimateConditions, index: StopNumber, value: string): void;
export function isLocalityQuery(value: string): boolean;
export function isNearbyQuery(value: string): boolean;
export function dateValid(value: unknown, earliest?: string): boolean;
export function quoteDate(time?: Date | number): string;
export function writeMoveDate(record: EstimateConditions, day: string, deferred?: boolean, period?: string): void;
export function writePickupDate(record: EstimateConditions, day: string, deferred?: boolean): void;
export function hasCarryAnswer(record: EstimateConditions, index: StopNumber): boolean;
export function rememberConditions(record: EstimateConditions, index: StopNumber): void;
export function refreshChanges(record: EstimateConditions, index: StopNumber): void;
export function confirmTransportConditions(record: EstimateConditions, index: StopNumber): void;
export function confirmFloorConditions(record: EstimateConditions, index: StopNumber): void;
export function clearInvalidGroundCarry(record: EstimateConditions, index: StopNumber): true | undefined;
export function dialConditions(input: EstimateConditions): EstimateConditions;
