// The host owns this endpoint and its cookie. The estimate UI never handles access tokens.
export async function readAccountSession(path: string, signal: AbortSignal): Promise<unknown | null> {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) throw Error('계정 세션은 서비스와 같은 출처에서 확인해야 해요.');
  const response = await fetch(url, {
    signal,
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { Accept: 'application/json' },
  });
  if (response.status === 401 || response.status === 204) return null;
  if (!response.ok) throw Error('로그인 정보를 불러오지 못했어요.');
  return response.json();
}
