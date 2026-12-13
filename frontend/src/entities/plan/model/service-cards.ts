export const vanCarryChoices = [
  ['단순 운송', '차량 앞에서', '차까지 직접 옮기고 함께 실어요'],
  ['일반이사', '집 안까지', '함께 들 분이 있는지에 따라 비용이 달라요'],
] as const;

export const unknownServiceAnswer = '아직 모르겠어요';

export function householdChoices(packing?: string) {
  const kitchen =
    packing === '상담 후 결정'
      ? '주방·옷은 상담 후 결정'
      : packing && packing !== '필요해요'
        ? '주방·옷은 직접 포장'
        : '주방 짐과 옷도 포장';
  return [
    ['포장이사', '포장부터 새집 정리까지', '포장이사 · ' + kitchen],
    ['반포장이사', '포장과 운반까지', '반포장이사 · 정리는 직접'],
    ['일반이사', '운반만', '일반이사 · 포장과 정리는 직접'],
    ['상담 후 결정', unknownServiceAnswer, '견적서에서 방식별 비용 확인'],
  ] as const;
}
