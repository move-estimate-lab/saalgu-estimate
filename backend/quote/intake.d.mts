import type reviewFields from './review-fields.json';

export type EstimateReviewSubject = keyof typeof reviewFields.estimate;
export type StopReviewSubject = keyof typeof reviewFields.stop;
export type ItemReviewSubject = keyof typeof reviewFields.item;
export type ReviewSubject = EstimateReviewSubject | StopReviewSubject | ItemReviewSubject;
export const staffStatuses: readonly ['대기', '상담 중', '완료'];
export const summaryPlanFields: readonly ['type', 'size', 'storagePacking', 'helpers0', 'helpers1'];
export const contactFields: readonly ['name', 'phone', 'contactTime', 'verification', 'demoVerified', 'consents'];
export const previousReviewLists: Readonly<Partial<Record<ItemReviewSubject, string>>>;
