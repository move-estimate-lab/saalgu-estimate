import { ActionError } from '../../shared/model/action-error';
import { issueShareLink, revokeShareLink } from './query/links';
import { linkOwners } from './storage/link-owners';

export async function issueManagedLink(kind, payload, isCurrent) {
  const result = await issueShareLink(kind, payload);
  const { token, revoke } = result;
  // A PIN that never reached the customer should not leave a live, unmanageable link.
  if (!isCurrent()) {
    try {
      await revokeShareLink({ token, revoke });
    } catch {
      linkOwners.remember(kind, result);
    }
    return null;
  }
  if (!linkOwners.remember(kind, result)) {
    await revokeShareLink({ token, revoke });
    throw new ActionError('이 기기에 폐기 권한을 저장하지 못해 링크를 취소했어요.');
  }
  return result;
}

export async function revokeManagedLink(token) {
  const owner = linkOwners.find(token);
  if (owner) await revokeShareLink(owner);
  linkOwners.forget(token);
}
