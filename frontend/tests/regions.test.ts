import assert from 'node:assert/strict';
import { test } from 'vitest';
import { regionPoints, regionPoint } from '@move-estimate-lab/quote-domain';
import { isLocalityQuery } from '@move-estimate-lab/quote-domain/estimate-record';

test('regions', () => {
  for (const [label, lat, lon] of regionPoints) {
    const address = label === '광주' ? '광주광역시' : label;
    const point = regionPoint(address);
    assert.equal(point?.label, label, address);
    assert.equal(point.lat, lat);
    assert.equal(point.lon, lon);
    assert(lat > 32 && lat < 39 && lon > 124 && lon < 132, label);
  }
  for (const [address, label] of [
    ['서울 중구 세종대로 110', '서울 중구'],
    ['(04524) 서울특별시 중구 세종대로 110', '서울 중구'],
    ['부산광역시해운대구', '부산 해운대구'],
    ['서울시청', '서울'],
    ['부산 해운대구청', '부산 해운대구'],
    ['해운대구 우동', '부산 해운대구'],
    ['서울시 강서구', '서울 강서구'],
    ['부산 강서구', '부산 강서구'],
    ['경기 광주시', '경기 광주시'],
    ['광주 광산구', '광주 광산구'],
    ['강원특별자치도 고성군', '강원 고성군'],
    ['경상남도 고성군', '경남 고성군'],
    ['전라북도 전주시 완산구', '전북 전주시'],
    ['세종특별자치시 조치원읍', '세종'],
    ['제주특별자치도 제주시', '제주 제주시'],
    ['대구광역시 군위군', '대구 군위군'],
    ['인천 영종구', '인천 영종구'],
    ['서울 강남구'.normalize('NFD'), '서울 강남구'],
  ])
    assert.equal(regionPoint(address)?.label, label, address);
  for (const address of [
    null,
    undefined,
    '',
    '미정',
    '강서구',
    '중구',
    '경기',
    '제주',
    '광주',
    '광주시',
    '고성군',
    '서울 해운대구',
    '인천 중구',
    '가상로 34 강남구 아파트',
  ])
    assert.equal(regionPoint(address), null, String(address));
  console.log('Regional point lookup PASS', regionPoints.length);

  // A region may provide an approximate distance while the user typed a building.
  for (const address of [
    '마포구청',
    '강남구청역',
    '서울 성동구 가상빌딩',
    '서울 중구 세종대로 110',
    '가상아파트 101동',
  ])
    assert.equal(isLocalityQuery(address), false, address);
  for (const address of [
    '서울 강남구',
    '마포구',
    '강서구',
    '서울시',
    '부산광역시해운대구',
    '서울 마포구 성산동',
    '성산2동',
    '마포구청 근처',
    '강남역 주변',
  ])
    assert.equal(isLocalityQuery(address), true, address);
});
