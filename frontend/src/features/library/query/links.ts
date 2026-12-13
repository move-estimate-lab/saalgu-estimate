import { ActionError } from '../../../shared/model/action-error';
import { readIssuedLink } from '../adapter/link';
import { shareApi } from '../api/share';
import type { IssuedLink, LinkOwner } from '../contracts/link';

export async function issueShareLink(kind: string, data: object): Promise<IssuedLink> {
  const result = await shareApi.create(kind, data);
  return readIssuedLink(result);
}
export async function revokeShareLink(owner: LinkOwner) {
  const result = await shareApi.revoke(owner);
  if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true)
    throw new ActionError('링크 폐기를 확인하지 못했어요.');
}
