import { dialApi } from '../api/dial';
import type { DialIssue, DialLookup } from '../contracts/dial';
import { dialReceipt, dialIssueResult, readDialTicket, dialIsActive } from '../adapter/dial';

// Never cache a staff lookup. A customer can revoke access at any moment.
export const dialQuery = {
  issue: async (request: DialIssue) => dialIssueResult(await dialApi.issue(request)),
  current: async (owner: string) => dialReceipt(await dialApi.current(owner)),
  revoke: async (owner: string, id: string) => dialReceipt(await dialApi.revoke(owner, id)),
  lookup: async (request: DialLookup) => readDialTicket(await dialApi.lookup(request)),
  active: async (request: DialLookup & { id: string }) => dialIsActive(await dialApi.active(request)),
};
