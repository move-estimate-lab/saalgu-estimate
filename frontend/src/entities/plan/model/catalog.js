// Each answer narrows the work the customer wants the crew to take on.
const moveGuide = {
  packing: {
    title: '포장은 누가 할까요?',
    options: [
      ['업체에 맡길게요', 'unpack'],
      ['제가 직접 할게요', 'carry'],
    ],
  },
  unpack: {
    title: '새집에서 짐을 풀고 정리하는 일은요?',
    options: [
      ['정리까지 맡길게요', '포장이사'],
      ['정리는 제가 할게요', '반포장이사'],
    ],
  },
  carry: {
    title: '집과 트럭 사이도 직접 옮길 수 있나요?',
    options: [
      ['네, 기사님과 함께 싣고 내릴게요', '단순 운송'],
      ['집 안까지 옮겨 주세요', '일반이사'],
    ],
  },
};

const areas = ['약 33㎡ 이하', '약 34~66㎡', '약 67~149㎡', '약 150㎡ 이상'];

const services = {
  포장이사: '짐 포장과 새집 정리를 맡겨요. 주방 짐과 옷은 따로 선택해요.',
  반포장이사: '포장은 맡기고 새집 정리는 직접 해요.',
  일반이사: '일반이사 · 집 안까지 운반',
  '단순 운송': '차까지 직접 옮겨 주세요. 싣고 내릴 때 기사님이 도와드려요.',
  보관이사: '입주 전까지 짐을 맡겨요. 포장 추가비는 별도예요.',
  '상담 후 결정': '상담할 때 함께 골라도 돼요.',
};

// Older records used the compact label as the stored unanswered selection.
export const deferredService = '상담 후 결정';
export function normalizedServiceChoice(choice) {
  return choice === '미정' ? deferredService : choice;
}
const staffOptions = ['필요해요', '필요 없어요', '상담 후 결정'];

const staffLabels = {
  필요해요: '함께 맡길게요',
  '필요 없어요': '직접 할게요',
  '상담 후 결정': '나중에 정할게요',
};

export const kitchenChoiceLabels = {
  필요해요: '함께 맡기기',
  '필요 없어요': '직접 포장',
  '상담 후 결정': '나중에 결정',
};

export function kitchenChoiceLabel(value) {
  return kitchenChoiceLabels[normalizedServiceChoice(value)];
}


export { areas, moveGuide, services, staffLabels, staffOptions };

export const storageTimingAnswer = { label: '보관 후에 받아요', action: 'removeStorage' };
