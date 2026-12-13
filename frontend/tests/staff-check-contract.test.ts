import { reviewRows } from '../src/features/staff/adapter/review-checks';
import { expect, test } from 'vitest';
import { itemCatalog, priceEstimate, truck } from '@move-estimate-lab/quote-domain';
import { estimateConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { postalSelection } from '../src/features/address/adapter/postal-selection';
import { readDirectory } from '../src/features/address/adapter/search-results';
import { prepareIntake } from '../src/features/consultation/adapter/intake';
import { preparationOverview } from '../src/features/consultation/preparation';
import { readStaffDetail, readStaffList } from '../src/features/staff/adapter/responses';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';

const before = {
  size: '11~20평',
  type: '포장이사',
  staff: '필요 없어요',
  date: '2099-04-23',
  a0: '가상길 11',
  a1: '가상길 12',
  detail0: '201호',
  detail1: '503호',
  f0: '2층',
  f1: '5층',
  way0: '엘리베이터',
  way1: '상담 후 결정',
  verified1: true,
  largeItemStatus: '목록이 전부예요',
  looseItemStatus: '없어요',
  inventory: [{ name: '세탁기', sizeOnly: '8kg', count: 2 }],
};
const customer = { name: '테스트 고객', phone: '01000000000' };
const original = {
  ...before,
  ...customer,
  status: '상담 중',
  reviewed: ['출발지 직접 입력 주소 확인', '@spec/0'],
  quote: priceEstimate(before),
};
const plan = { type: before.type, size: before.size, storagePacking: null, helpers0: null, helpers1: null };

test('상담 목록과 상담 전후 견적은 각 화면에 필요한 정보만 사용한다', () => {
  const row = { id: 'synthetic', created: 1, status: original.status, call: true, service: plan.type, plan };
  const listing = readStaffList([{ ...row, ...customer, plan: { ...plan, private: true } }]);
  expect(listing).toEqual([row]);
  const raw = {
    ...original,
    secret: 'not a condition',
    photos: ['not a photo'],
    invalidLegacyChecks: ['@manualAddress0'],
    consultation: {
      revision: 3,
      changes: {
        ...customer,
        name: '덮어쓰기 금지',
        way1: '계단',
        a0: '가상길 33',
        detail0: '이전 호수',
        private: true,
      },
      removed: ['detail0', 'name'],
      answers: {
        '통화 메모': { field: 'note', value: '오후에 확인' },
        '예전 층수': { field: 'f1', value: '9층' },
      },
      quote: priceEstimate({ ...before, way1: '계단' }),
    },
  };
  const { estimate, customer: contact, review, photos } = readStaffDetail(raw);
  expect(contact).toEqual(customer);
  expect(photos).toEqual([]);
  expect(estimate.revision).toBe(3);
  expect(estimate.notes).toEqual({ '통화 메모': '오후에 확인' });
  expect(estimate.original).toMatchObject(before);
  expect(estimate.current).toMatchObject({ way1: '계단', detail1: '503호', f1: '5층' });
  expect(estimate.current).not.toHaveProperty('detail0');
  for (const data of [estimate.current, estimate.original]) {
    for (const key of ['phone', 'private', 'name', 'secret', 'photos', 'consultation', 'answers'])
      expect(data).not.toHaveProperty(key);
  }
  const rows = reviewRows(followUpChecklist(estimate.current, review.checked, review.obsolete));
  expect(rows.find((row) => row.id === '@manualAddress0')).toMatchObject({ checked: false });
  expect(rows.find((row) => row.id === '@spec/0')).toMatchObject({ checked: true });
  expect(rows.some((row) => row.id === '@transport1')).toBe(false);
});

test('손상된 리비전, 확인 목록과 잘못된 금액을 유효한 상담 답변으로 취급하지 않는다', () => {
  const valid = { revision: 1, changes: {}, removed: [], quote: original.quote };
  for (const change of [
    { revision: -1 },
    { revision: 1.2 },
    { removed: [{}] },
    { answers: { note: { field: 'note', value: 2 } } },
    { quote: { ...original.quote, high: original.quote.high + 1 } },
  ])
    expect(() => readStaffDetail({ ...original, consultation: { ...valid, ...change } })).toThrow();
  expect(() => readStaffDetail({ ...original, reviewed: [true] })).toThrow();
  expect(() => readStaffDetail({ ...original, status: '열람' })).toThrow();
  expect(() => readStaffList([{ id: 'invalid', plan }])).toThrow();
});

test.each([
  ['포장', before.size, before.type],
  ['용달', truck, '일반이사'],
])('%s 고객이 확인한 규격과 운반 방법은 재질문하지 않는다', (_, size, type) => {
  const draft = { ...before, size, type };
  const washer = itemCatalog.families
    .get('세탁기')
    .find((item) => item.name.includes('드럼') && item.name.includes('8kg'));
  const updated = {
    ...draft,
    inventory: [{ name: '세탁기', description: washer.name, count: 2 }],
    way1: '엘리베이터',
  };
  const start = preparationOverview(draft);
  expect(start.tasks.some((row) => row.target === 'item0')).toBe(true);
  const { payload } = prepareIntake(
    { ...updated, ...customer },
    { time: '2030-04-01T12:00:00Z', call: true, pictures: [], attach: false },
  );
  const revised = readStaffDetail({
    ...payload,
    reviewed: [],
    status: '대기',
    quote: priceEstimate(estimateConditions(payload)),
  }).estimate.current;
  expect(revised.inventory).toEqual(updated.inventory);
  expect(revised.detail0).toBe('201호');
  expect(revised.way1).toBe('엘리베이터');
  expect(preparationOverview(revised).tasks.some((row) => ['item0', 'transport1'].includes(row.target))).toBe(
    false,
  );
  expect(
    reviewRows(followUpChecklist(revised, [])).some((row) => ['@spec/0', '@transport1'].includes(row.id)),
  ).toBe(false);
});

test('공동주택 및 청사 검색은 주소가 확정됐다고 기록하지 않는다', () => {
  const common = { name: '가상 건물', address: '가상로 16-14', dong: '가상동' };
  const { places } = readDirectory([
    common,
    { ...common, source: 'civic', name: '가상구청', address: '가상로 3' },
  ]);
  const [origin, destination] = places.map((place) => postalSelection(place.selection)!);
  expect([origin.verified, destination.verified]).toEqual([false, false]);
  const current = {
    ...before,
    a0: origin.address,
    a1: destination.address,
    site0: origin.site,
    site1: destination.site,
    verified1: false,
  };
  const notes = reviewRows(followUpChecklist(current, [])).map((row) => row.label);
  expect(notes).toEqual(expect.arrayContaining(['출발지 공동주택 주소 확인', '도착지 청사 주소 확인']));
  expect(postalSelection({ address: '가상로 1', manual: true })?.verified).toBe(false);
  expect(postalSelection({ address: '가상로 1', site: { id: 'kakao-place:test' } })?.verified).toBe(true);
  expect(() => readDirectory([{ ...common, source: 'unknown' }])).toThrow();
});

test('별도 견적은 실제 품목 행을 참조하며 이전 필터 순서로 저장한 확인도 취소할 수 있다', () => {
  const estimate = { ...before, inventory:[{ name:'의자', count:1 }, { name:'에어컨', description:'시스템에어컨', count:1 }] };
  const subject = (keys: string[]) => reviewRows(followUpChecklist(estimate,keys)).find(row=>row.label.includes('별도 견적'));
  expect(subject([])).toMatchObject({id:'@handling/1',checked:false});
  expect(subject(['@handling/1'])).toMatchObject({checked:true, storedKey:'@handling/1'});
  expect(subject(['@separate/0'])).toMatchObject({checked:true, storedKey:'@separate/0'});
  expect(subject(['@separate/1'])).toMatchObject({checked:false});
  const repeated = {...estimate, inventory:[...estimate.inventory, {...estimate.inventory[1],count:3}]};
  const rows = reviewRows(followUpChecklist(repeated,['@handling/1']));
  expect(rows.filter(row=>row.id.startsWith('@handling/')).map(row=>[row.id,row.checked])).toEqual([
    ['@handling/1',true], ['@handling/2',false]
  ]);
});
