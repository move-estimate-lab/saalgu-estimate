import { regionPoints } from "./region-data.mjs";

// Match administrative names at the start of the address. Street and building
// names may themselves contain district names, so never search arbitrary text.
export const regionAliases = {
  서울: ['서울특별시', '서울시'],
  부산: ['부산광역시', '부산시'],
  대구: ['대구광역시', '대구시'],
  인천: ['인천광역시', '인천시'],
  광주: ['광주광역시', '광주시'],
  대전: ['대전광역시', '대전시'],
  울산: ['울산광역시', '울산시'],
  세종: ['세종특별자치시', '세종시'],
  경기: ['경기도'],
  강원: ['강원특별자치도', '강원도'],
  충북: ['충청북도'],
  충남: ['충청남도'],
  전북: ['전북특별자치도', '전라북도'],
  전남: ['전라남도'],
  경북: ['경상북도'],
  경남: ['경상남도'],
  제주: ['제주특별자치도', '제주도']
};

export const regionIndex = new Map();

export function indexRegion(name, point) {
  const prior = regionIndex.get(name);
  regionIndex.set(name, prior === undefined || prior === point ? point : null);
}

for (const [label, lat, lon] of regionPoints) {
  const point = {
    label,
    lat,
    lon
  };
  const [province, district] = label.split(' ');
  const provinces = [province, ...regionAliases[province]];
  if (!district) {
    for (const name of provinces) indexRegion(name, point);
    continue;
  }
  const names = district.length > 2 ? [district, district.slice(0, -1)] : [district];
  for (const name of names) {
    // A province abbreviation alone (e.g. 제주) cannot identify a city.
    indexRegion(name, Object.hasOwn(regionAliases, name) ? null : point);
    for (const prefix of provinces) indexRegion(prefix + name, point);
  }
}

export function regionPoint(address) {
  if (typeof address !== 'string') return null;
  const [first, second] = address.normalize('NFC').trim().replace(/^(?:대한민국\s+)?(?:\(?\d{5}\)?\s+)?/, '').split(/[\s,()]+/).map(token => token.replace(/([시군구])청(?:역)?$/, '$1'));
  const pair = second && first + second;
  if (regionIndex.has(pair)) return regionIndex.get(pair);
  const point = regionIndex.get(first);
  if (!point) return null;
  // Reject an incompatible district instead of pricing the entire metro area.
  if (second && !point.label.includes(' ') && point.label !== '세종' && /[시군구]$/.test(second)) return null;
  return point;
}
