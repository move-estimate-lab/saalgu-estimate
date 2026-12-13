import { itemWork } from '@move-estimate-lab/quote-domain';
import type { InventoryItem } from '../../inventory/model/types';
import { inspectionCue, kindTip, specificationTip } from '../../inventory/model/inspection';

export const preparationHelp = {
  size: {
    title: '계약서에서 집 크기 확인하기',
    cue: '계약서 면적 확인',
    body: '계약서나 부동산 매물에 표시된 면적을 확인해 보세요.',
  },
  lift: {
    title: '관리실에 엘리베이터 이용 문의하기',
    cue: '관리실에 승강기 이용 문의',
    body: '관리사무소에 “이삿짐을 엘리베이터로 옮겨도 되나요? 예약이나 보양비가 필요한가요?”라고 물어보세요.',
  },
  helpers: {
    cue: '당일 짐 들 사람 확인',
    title: '도울 인원 세는 법',
    body: '이사 당일 그 장소에서 기사님과 짐을 직접 들 수 있는 분만 세어 주세요. 본인도 도우면 포함해요.',
  },
  storage: {
    cue: '퇴거일과 입주일 확인',
    title: '두 날짜 확인하는 법',
    body: '지금 집에서 짐을 빼는 날과 새집에 짐을 들일 수 있는 날을 확인해 주세요. 두 날짜로 보관 기간을 계산해요.',
  },
  boxes: {
    cue: '박스나 수납칸 세기',
    title: '잔짐 가늠하는 법',
    body: '이미 싼 박스는 직접 세고, 남은 짐은 옷장이나 주방 수납장 몇 칸을 차지하는지 살펴보세요.',
  },
};

export type CheckTip = { title: string; body: string; cue?: string };

export function workTip(items?: readonly InventoryItem[]) {
  const { origin, destination, label } = itemWork.labels(items, 'unconfirmed');
  if (!label) return;
  const title =
    origin && destination
      ? '분해와 ' + destination + ' 구분하기'
      : origin
        ? '출발지 분해가 필요한 경우'
        : '도착지 ' + destination + (destination.endsWith('조립') ? '이' : '가') + ' 필요한 경우';
  const arrival =
    destination === '조립'
      ? '가구를 다시 맞추는'
      : destination === '설치'
        ? '가전 등을 연결하거나 고정하는'
        : '가구를 다시 맞추거나 가전을 연결하는';
  const body = [
    origin && '출발지에서는 짐이 문이나 복도를 그대로 통과하기 어려울 때 분해해요.',
    destination && '도착지에서는 ' + arrival + ' 작업이에요. 직접 하거나 따로 맡기면 ‘필요 없음’을 고르세요.',
  ]
    .filter(Boolean)
    .join(' ');
  return { title, body, label };
}

export function itemTip(name: string, kindOnly = false): CheckTip {
  return {
    title: name + (kindOnly ? ' 종류 구분하는 법' : ' 규격 찾는 법'),
    cue: inspectionCue(name, kindOnly),
    body: kindOnly ? kindTip(name) : specificationTip(name),
  };
}
