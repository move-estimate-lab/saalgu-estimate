import type { SavedContact } from '../contracts/phone';
export function readSavedContact(raw: unknown): SavedContact {
  const value = raw as Partial<SavedContact> | null;
  if (
    !value ||
    typeof value.phone !== 'string' ||
    (value.verification != null && typeof value.verification !== 'string') ||
    (value.demoVerified != null && typeof value.demoVerified !== 'boolean')
  )
    throw Error('저장된 연락처를 확인하지 못했어요.');
  return {
    phone: value.phone,
    verification: value.verification ?? null,
    demoVerified: value.demoVerified ?? null,
  };
}
