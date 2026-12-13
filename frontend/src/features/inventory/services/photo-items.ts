const objectNames: Record<string, string> = {
  chair: '의자',
  couch: '소파',
  sofa: '소파',
  bed: '침대',
  'dining table': '식탁',
  tv: 'TV',
  refrigerator: '냉장고',
  microwave: '전자레인지',
  oven: '오븐',
  'potted plant': '화분',
  suitcase: '여행가방',
};

export function suggestedItems(detections: { class: string }[]) {
  const counts = new Map<string, number>();
  for (const detection of detections) {
    if (!Object.hasOwn(objectNames, detection.class)) continue;
    const name = objectNames[detection.class];
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count, source: '사진 제안' }));
}

export const photoLimits = { count: 3, bytes: 16_000_000 };

export function mergePhotoSuggestions(pictures: string[], jpeg: string) {
  if (pictures.includes(jpeg)) return 'duplicate';
  return pictures.length < photoLimits.count ? 'add' : 'full';
}
