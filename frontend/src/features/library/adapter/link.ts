import type { IssuedLink } from '../contracts/link';

export function readIssuedLink(raw: unknown): IssuedLink {
  const result = raw as Partial<IssuedLink> | null;
  if (
    !result ||
    typeof result.token !== 'string' ||
    typeof result.revoke !== 'string' ||
    typeof result.pin !== 'string' ||
    typeof result.expires !== 'number' ||
    !Number.isFinite(result.expires)
  )
    throw Error('공유 링크를 읽지 못했어요.');
  return { token: result.token, revoke: result.revoke, pin: result.pin, expires: result.expires };
}
