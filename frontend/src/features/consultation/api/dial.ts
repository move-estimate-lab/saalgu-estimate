import { requestDemo } from '../../../shared/api/request';
import type { DialIssue, DialLookup } from '../contracts/dial';

export const dialApi = {
  issue: (request: DialIssue) => requestDemo('dial-issue', request),
  current: (owner: string) => requestDemo('dial-current', { owner }),
  revoke: (owner: string, id: string) => requestDemo('dial-revoke', { owner, id }),
  lookup: (request: DialLookup) => requestDemo('dial-read', request),
  active: (request: DialLookup & { id: string }) => requestDemo('dial-active', request),
};
