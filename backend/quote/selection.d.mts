export type PackingScope = '포장이사' | '반포장이사' | '일반이사' | '단순 운송';
export interface ServiceRecord {
  type?: string;
  staff?: string;
  storagePacking?: string;
  storageKitchen?: string;
  date?: string;
  pickupDate?: string;
  storagePeriod?: string;
  serviceDrafts?: {staff?: string; storagePacking?: string; storagePeriod?: string};
}
export function deferredScope(record: ServiceRecord): boolean;
export function hasStorage(record: { type?: string }): boolean;
export function readSelection(record: ServiceRecord): { storage: boolean; packing?: PackingScope };
export function setStorage(record: ServiceRecord, enabled: boolean): void;
export function chooseScope(record: ServiceRecord, scope: string): void;
export function applyQuestionScope(record: ServiceRecord, type: string, edit?: {serviceOnly?:boolean} | null): void;

export interface RateScope {
  type: PackingScope;
  staff?: '필요해요' | '필요 없어요' | '상담 후 결정';
  help?: '있음' | '없음' | '미정';
}
export const vanScopes: readonly (RateScope & { key: 'vehicle' | 'together' | 'crew' })[];
export const householdScopes: readonly RateScope[];
export function setCarryHelp(record: ServiceRecord, answer: string): void;
export function applyRateScope(record: ServiceRecord, option: RateScope): void;
