export type CaseVersion = 'before' | 'after';

export function staffEstimateUrl(id: string, version: CaseVersion = 'after') {
  const params = new URLSearchParams({ staff: '', case: id });
  if (version === 'before') params.set('version', version);
  return '?' + params;
}
