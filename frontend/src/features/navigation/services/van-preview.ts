import { vanScopes } from '@move-estimate-lab/quote-domain/selection';

export function vanPreviewPath(key: string) {
  return 'van/' + key;
}

export function vanPreviewKey(path: string) {
  return vanScopes.find(option => vanPreviewPath(option.key) === path)?.key || '';
}
