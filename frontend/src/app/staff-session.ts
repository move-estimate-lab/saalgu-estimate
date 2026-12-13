import type { CaseSession } from '../features/staff/model/case-edits';

// The document hosts a single route. Only the composition root and its
// external tool windows need this pointer. React editors use their own session.
export const staffSession: { current?: CaseSession } = {};
