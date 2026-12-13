import { expect, it } from 'vitest';
import { reviewPreview } from '../src/app/quote/review-preview';
import { itemCatalog, priceEstimate, truck } from '@move-estimate-lab/quote-domain';
import { handlingBasis, inventoryBasis } from '../src/entities/inventory/model/summary';
import { cargoItems } from '../src/entities/inventory/model/document';
import { itemWorkOptions } from '../src/entities/inventory/adapter/work-options';
import { inventoryRecall, largeItemQuestion } from '../src/entities/inventory/model/packing-check';
import { questionView, reviewThread } from '../src/features/conversation/adapter/question-view';
import { comparisonTerms } from '../src/features/review/services/assumptions';
import { estimateDocument } from '../src/entities/estimate/adapter/estimate-document';

it('미정 운반의 추가비는 차량만과 집 안까지 운반에서 구분된다', () => {
  const data = { size: truck, type: '상담 후 결정' };
  const price = priceEstimate(data);
  expect(price.options.filter((row) => row.carryExtra).map((row) => row.help)).toEqual(['있음', '없음']);
  expect(price.pendingCosts).not.toContain('운반');
  expect(comparisonTerms(data, price).excluded).toContain('집 안 운반');
  const rows = estimateDocument({ data, price }, { includePrice: true }).price!.rows;
  expect(rows.find((row) => row.label.includes('차량만'))!.value).not.toContain('운반 추가비');
  expect(rows.find((row) => row.label.includes('기사님과'))!.value).toContain('운반 추가비');
  const elevator = priceEstimate({ ...data, f0: '3', f1: '4', way0: '엘리베이터', way1: '엘리베이터' });
  expect(elevator.options.some((row) => row.carryExtra)).toBe(false);
});

it('도울 인원 미정으로 가격을 선택해도 운반 범위와 수정 경로가 남는다', () => {
  const data = { size: truck, type: '일반이사', helpers0: '미정', helpers1: '미정' };
  const scope = reviewThread(data).find((turn) => turn.id === 'scope');
  expect(scope?.answer).toMatch(/집 안 운반.*인원 미정/);
  expect(scope?.edit?.action).toBe('chatVanScope');
  expect(reviewThread({ size: truck }).find((turn) => turn.id === 'scope')).toBeUndefined();
});

it('누락 품목은 질문에만 표시하고 예전 답에 나중에 선택한 목록을 소급하지 않는다', () => {
  const data = { size: '11~20평', type: '포장이사', inventory: [{ name: '책상', count: 1 }] };
  const current = questionView(data, { id: 'largeItemStatus', van: false })!.current;
  expect(current.question).toMatch(/세탁기.*에어컨/);
  const edited = { ...data, largeItemStatus: '나중에 확인', inventory: [{ name: '냉장고', count: 1 }] };
  expect(reviewThread(edited).find((turn) => turn.id === 'largeItemStatus')?.question).not.toMatch(
    /책상|세탁기|냉장고/,
  );
});

it('설치 요청은 규격 미정과 같은 규격 복귀에서 유지하고 지원하지 않는 품목으로 바꾸면 해제한다', () => {
  const item = {
    name: '냉장고',
    count: 1,
    description: '양문형냉장고(4도어)',
    selfDisassembly: true,
    install: true,
  };
  itemCatalog.choose(item, '양문형냉장고', { sizeUnspecified: true });
  expect(itemWorkOptions(item).selected).toMatch(/직접 분해.*설치 요청/);
  expect(priceEstimate({ size: truck, type: '단순 운송', inventory: [item] }).pendingCosts).toContain(
    '분해·설치',
  );
  itemCatalog.choose(item, '양문형냉장고(4도어)');
  expect(item).toMatchObject({ install: true, selfDisassembly: true });
  itemCatalog.choose(item, '와인냉장고');
  expect(item.install).toBeUndefined();
  expect(item.selfDisassembly).toBeUndefined();
  itemCatalog.choose(item, '양문형냉장고(4도어)');
  expect(item.install).toBeUndefined();
});

it('같은 품목의 다른 규격은 수량을 합산하고 취급비에 포함되지 않은 품목을 명시한다', () => {
  const data = {
    inventory: [
      { name: '책상', description: '책상(1200)', count: 2 },
      { name: '책상', description: '책상(1800)', count: 1 },
      { name: '에어컨', description: '벽걸이에어컨', count: 1 },
    ],
  };
  expect(inventoryBasis(data)).toBe('책상 3개 외 1종');
  expect(handlingBasis(data)).toBe('책상 3개 취급');
  expect(cargoItems(data)[2].notes).toContain('별도 견적');
});

it('용달에는 집 전체 짐 질문을 붙이지 않고 포장 목록에서는 빠진 연관 품목만 떠올리게 한다', () => {
  const desk = { name: '책상', count: 1 };
  const short = { size: '11~20평', type: '포장이사', inventory: [desk] };
  expect(inventoryRecall({ ...short, size: truck, type: '단순 운송' })).toBe('');
  expect(inventoryRecall(short)).toBe('');
  expect(largeItemQuestion(short)).toMatch(/세탁기.*에어컨/);
  const items = [desk, { name: '침대', count: 1 }, { name: '세탁기', count: 1 }];
  const long = { ...short, inventory: items };
  expect(inventoryRecall(long)).toMatch(/건조기.*에어컨/);
  expect(inventoryRecall(long)).not.toMatch(/세탁기|침대/);
  expect(inventoryRecall({ ...long, largeItemStatus: '목록이 전부예요' })).toBe('');
  expect(inventoryRecall({ ...long, largeItemStatus: '나중에 확인' })).toBe('');
  expect(inventoryRecall({ ...long, inventory: [...items, { name: '에어컨', count: 1 }] })).not.toMatch(/에어컨/);
  expect(inventoryRecall({ ...long, inventory: [desk, items[1], { ...items[2], description: '워시타워' }] }))
    .not.toMatch(/건조기/);
});

it('계산 중에는 같은 견적과 서비스의 이전 금액만 유지하고 실패나 고정가에는 쓰지 않는다', () => {
  const estimate = { size: '11~20평', type: '포장이사' };
  const updated = { ...estimate, size: '21~45평' };
  const quote = priceEstimate(estimate);
  const next = priceEstimate(updated);
  const previous = { page: 'current', estimate, status: 'ready' as const, quote };
  const pending = { page: 'current', estimate: updated, status: 'pending' as const, quote: next };
  reviewPreview(previous);
  expect(reviewPreview(pending)).toBe(quote);
  expect(reviewPreview({ ...pending, page: 'different' })).toBe(next);
  const other = { ...updated, type: '반포장이사' };
  const different = priceEstimate(other);
  expect(reviewPreview({ ...pending, estimate: other, quote: different })).toBe(different);
  expect(reviewPreview({ ...pending, status: 'failed' })).toBe(next);
  reviewPreview({ ...previous, quote: { ...quote, fixedAmount: 1100000 } });
  expect(reviewPreview(pending)).toBe(next);
});
