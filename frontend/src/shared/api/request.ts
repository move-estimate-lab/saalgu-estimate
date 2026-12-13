export async function requestDemo(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: signal || AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const error = Error(
      response.status === 403
        ? '접근 권한을 확인해 주세요.'
        : '연결에 실패했어요. 다시 시도해 주세요.',
    );
    throw Object.assign(error, { status: response.status });
  }
  return response.json();
}
