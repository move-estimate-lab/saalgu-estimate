import { requestDemo } from '../../../shared/api/request';

export function searchPostalAddress(query: string, page: number, signal?: AbortSignal) {
  return requestDemo('address-search', { query, page }, signal);
}

export function searchBuildings(query: string, signal?: AbortSignal) {
  return requestDemo('buildings', { query }, signal);
}
