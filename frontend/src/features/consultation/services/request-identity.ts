import type { SubmitRecord } from '../contracts/submission';

interface RequestOwner {
  id: string;
  editKey: string;
  run?: string;
  signature?: string;
}

// The attempt timestamp changes on retry. Every submitted answer and attachment
// remains part of the identity, including which form collected the answers.
export async function requestSignature(payload: SubmitRecord) {
  const { time: _time, ...answers } = payload;
  const canonical = JSON.stringify(answers, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, value[key]]),
        )
      : value,
  );
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function sameRequest(owner: RequestOwner | null | undefined, run: string, signature: string) {
  if (!owner) return false;
  // Existing tabs persisted the page run as the request ID, without a signature.
  if (owner.run === undefined && owner.signature === undefined) return owner.id === run;
  return owner.run === run && owner.signature === signature;
}
