import { searchBuildings, searchPostalAddress } from '../api/postal-search';
import { readDirectory, readSearchResults } from '../adapter/search-results';
export async function postalSearch(query: string, page = 1, signal?: AbortSignal) {
  return readSearchResults(await searchPostalAddress(query, page, signal));
}

export async function directorySearch(query: string, signal?: AbortSignal) {
  return readDirectory(await searchBuildings(query, signal));
}
