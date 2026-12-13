import type { PostalSelection } from '../../../entities/address/model/address-answer';

export type AddressPlace = {
  key: string;
  title: string;
  addresses: { label: string; text: string; number?: string }[];
  selection: PostalSelection;
};
type SearchResults =
  | { provider: 'postcode' }
  | { provider: 'local'; places: AddressPlace[]; more: boolean }
  | { provider: 'directory'; places: AddressPlace[]; more: false };
export type LocalResults = Exclude<SearchResults, { provider: 'postcode' }>;

function roadLine(text: string) {
  const pieces = text.match(/^(.+)\s+(\d+(?:-\d+)?)$/);
  return { label: '도로명', text: pieces?.[1] ?? text, number: pieces?.[2] };
}

function placeResult(source: unknown): AddressPlace {
  if (!source || typeof source !== 'object') throw Error('잘못된 주소 검색 결과');
  const { name, road, lot, id } = source as Record<string, unknown>;
  if (
    typeof name !== 'string' ||
    typeof road !== 'string' ||
    typeof lot !== 'string' ||
    typeof id !== 'string' ||
    !(road || lot)
  )
    throw Error('잘못된 주소 검색 결과');
  const title = name || road || lot;
  const addresses = [
    ...(road && road !== title ? [roadLine(road)] : []),
    ...(lot && lot !== title ? [{ label: '지번', text: lot }] : []),
  ];
  return {
    key: JSON.stringify([name, road, lot]),
    title,
    addresses,
    selection: { address: road || lot, site: { id: id ? 'kakao-place:' + id : '', name, multi: false } },
  };
}
export function readSearchResults(source: unknown): SearchResults {
  if (!source || typeof source !== 'object' || !('provider' in source))
    throw Error('잘못된 주소 검색 응답');
  if (source.provider === 'postcode') return { provider: 'postcode' };
  if (
    source.provider !== 'local' ||
    !('places' in source) ||
    !Array.isArray(source.places) ||
    !('more' in source) ||
    typeof source.more !== 'boolean'
  )
    throw Error('잘못된 주소 검색 응답');
  return { provider: 'local', places: source.places.map(placeResult), more: source.more };
}
export function appendPlaces(previous: AddressPlace[], next: AddressPlace[]) {
  return [...new Map([...previous, ...next].map((place) => [place.key, place])).values()];
}

function directoryPlace(row: unknown): AddressPlace {
  if (row === null || typeof row !== 'object') throw Error('잘못된 건물 검색 결과');
  const { name, address, dong, source } = row as Record<string, unknown>;
  if (typeof name !== 'string' || typeof address !== 'string' || !address.trim() ||
      typeof dong !== 'string' || (source !== undefined && source !== 'civic'))
    throw Error('잘못된 건물 검색 결과');
  return {
    key: JSON.stringify([name, address, dong]),
    title: name || address,
    addresses: [
      ...(name ? [roadLine(address)] : []),
      ...(dong ? [{ label: '법정동', text: dong }] : []),
    ],
    selection: {
      address,
      site: { id: '', name, multi: false, source: source === 'civic' ? 'civic' : 'public-directory' },
    },
  };
}

export function readDirectory(rows: unknown): LocalResults {
  if (!Array.isArray(rows)) throw Error('건물 검색 결과를 읽지 못했어요.');
  return { provider: 'directory', places: rows.map(directoryPlace), more: false };
}
