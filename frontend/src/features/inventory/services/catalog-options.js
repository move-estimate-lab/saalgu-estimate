import { itemCatalog } from '@move-estimate-lab/quote-domain';

export function orderedCatalogOptions(item) {
  const family = itemCatalog.describe(item.name);
  if (!family || family.single) return null;
  const { legacy, sections, asksType } = family;
  const leadingTypes = {
    침대: ['일반침대', '수납형침대', '침대프레임', '아기침대'],
    냉장고: ['일반형냉장고', '양문형냉장고', '김치냉장고', '소형냉장고'],
    세탁기: ['드럼세탁기', '통돌이세탁기', '워시타워', '콤보세탁기'],
    소파: ['소파', '리클라이너소파', '카우치'],
    옷장: ['옷장', '붙박이장', '슬라이드옷장'],
  };
  const order = leadingTypes[item.name] || [];
  const rank = (name) => (order.includes(name) ? order.indexOf(name) : order.length);
  const bedSizes = ['싱글', '슈퍼싱글', '더블', '퀸', '킹', '라지킹', '캘리포니아킹'];
  function compareSizes(a, b) {
    const sizeA = bedSizes.indexOf(a.match(/\(([^()]*)\)$/)?.[1]);
    const sizeB = bedSizes.indexOf(b.match(/\(([^()]*)\)$/)?.[1]);
    if (sizeA >= 0 && sizeB >= 0) return sizeA - sizeB;
    return a.localeCompare(b, 'ko', {
      numeric: true,
    });
  }
  const groups = [...sections]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([base, names]) => ({ base, names: [...names].sort(compareSizes) }));
  return { groups, legacy, asksType };
}
