import { expect, it } from 'vitest';
import { itemCatalog, itemWork, priceEstimate, quoteConditions, truck } from '@move-estimate-lab/quote-domain';
import { dialConditions, type InventoryItem } from '@move-estimate-lab/quote-domain/estimate-record';
import { setStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../src/entities/estimate/model/form';
import { estimateDocument } from '../src/entities/estimate/adapter/estimate-document';
import { answerRemainingWork, setItemWork, workEditorRows } from '../src/entities/inventory/model/handling';
import { workReply, workSelection } from '../src/entities/inventory/adapter/work-options';
import { pendingCostLabels } from '../src/entities/quote/model/pending-cost';
import { prepareIntake } from '../src/features/consultation/adapter/intake';
import { preparationOverview } from '../src/features/consultation/preparation';
import { caseEstimateCard } from '../src/features/staff/adapter/active-record';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';

const contact = { call: true, pictures: [], attach: false, time: '2030-04-01T12:00:00Z' };
const washer: InventoryItem = { name: '세탁기', description: '워시타워', count: 1 };

it.each(['none', 'unsure'] as const)(
  'keeps the other half of an old %s answer when editing one stop',
  (workStatus) => {
    const origin = { ...washer, workStatus };
    const destination = { ...washer, workStatus };
    setItemWork(origin, { task: 'disassembly', answer: 'self' });
    setItemWork(destination, { task: 'installation', answer: 'crew' });
    expect(origin).not.toHaveProperty('workStatus');
    expect(destination).not.toHaveProperty('workStatus');
    expect(itemWork.answers(origin)).toEqual({ disassembly: 'self', installation: workStatus });
    expect(itemWork.answers(destination)).toEqual({ disassembly: workStatus, installation: 'crew' });
    for (const item of [origin, destination]) {
      const data = { size: '11~20평', type: '포장이사', inventory: [item] };
      const { payload } = prepareIntake(data, contact);
      expect(payload.inventory).toEqual([item]);
      expect(dialConditions(data).inventory).toEqual([item]);
    }
  },
);

it('limits the checklist, omitted costs and staff questions to the applicable work at each stop', () => {
  const item = { ...washer };
  const data = { size: '11~20평', type: '포장이사', inventory: [item] };
  const costs = () => pendingCostLabels(priceEstimate(quoteConditions(data)), data.inventory);
  const pending = () => preparationOverview(data).tasks.filter((t) => t.target === 'editWork');
  const reviewed = (answers: string[]) => followUpChecklist(data, answers).groups.flatMap((group) => group.items);
  setItemWork(item, { task: 'disassembly', answer: 'self' });
  expect(itemWork.answers(item).installation).toBeUndefined();
  setItemWork(item, { task: 'installation', answer: 'unsure' });
  expect(pending()).toMatchObject([{ short: '설치', label: '워시타워 설치 여부' }]);
  expect(costs()).toContain('설치비');
  setItemWork(item, { task: 'installation', answer: 'crew' });
  expect(pending()).toHaveLength(0);
  expect(reviewed([])).toContain('도착지 설치 가능 여부와 비용');
  expect(reviewed(['요청한 분해·설치의 가능 범위와 비용'])).not.toContain('도착지 설치 가능 여부와 비용');
  expect(reviewed([])).not.toContain('워시타워 설치 여부');
  expect(costs()).toContain('설치비');
  expect(costs()).not.toContain('분해·설치비');
  const price = priceEstimate(quoteConditions(data));
  const ledger = estimateDocument({ data, price }, { includePrice: true }).price!.rows.find(
    (row) => row.label === '미반영',
  );
  expect(ledger!.value).toContain('도착지 설치 비용');
  expect(ledger!.value).not.toContain('분해');
  setItemWork(item, { task: 'installation', answer: 'none' });
  expect(costs()).not.toContain('설치비');
  expect(itemWork.answers(item)).toEqual({ disassembly: 'self', installation: 'none' });
  setItemWork(item, { task: 'disassembly', answer: 'crew' });
  expect(costs()).toContain('분해비');
  expect(reviewed([])).toContain('출발지 분해 가능 여부와 비용');
});

it('counts actual units by place in a mixed reply and drops only incompatible work after a model change', () => {
  const desk: InventoryItem = { name: '책상', count: 3, description: '책상(1600)', selfDisassembly: true };
  const fridge: InventoryItem = {
    name: '냉장고',
    count: 1,
    description: '양문형냉장고(4도어)',
    disassemble: true,
    install: true,
  };
  const inventory = [desk, fridge];
  expect(workSelection(inventory).destination.map((row) => row.item)).toEqual([fridge]);
  expect(workReply({ inventory })).toMatch(/출발지 .*직접 분해 3개.*분해 요청 1개\n도착지 .*설치 요청 1개/);
  setItemWork(desk, { task: 'installation', answer: 'crew' });
  expect(desk.install).toBeUndefined();
  setItemWork(fridge, { task: 'installation', answer: 'unsure' });
  itemCatalog.choose(fridge, '양문형냉장고', { sizeUnspecified: true });
  expect(itemWork.answers(fridge)).toEqual({ disassembly: 'crew', installation: 'unsure' });
  itemCatalog.choose(fridge, '와인냉장고');
  expect(fridge.installationStatus).toBeUndefined();
  expect(fridge.disassemble).toBeUndefined();
  expect(desk.selfDisassembly).toBe(true);
});

it.each(['11~20평', truck])(
  'keeps both storage times for %s through the customer document, staff and handoff, outside pricing',
  (size) => {
    const times = { pickupTime: '오전 8시', deliveryTime: '오후 3시 이후' };
    const data: EstimateForm = {
      size,
      type: '보관이사',
      storagePacking: size === truck ? '일반이사' : '포장이사',
      date: '2099-05-03',
      pickupDate: '2099-05-06',
      ...times,
    };
    const { payload } = prepareIntake(data, contact);
    expect(payload).toMatchObject(times);
    expect(dialConditions(data)).toMatchObject(times);
    expect(quoteConditions(data)).not.toHaveProperty('pickupTime');
    expect(quoteConditions(data)).not.toHaveProperty('deliveryTime');
    const customer = estimateDocument({ data }, { includePrice: false });
    const staff = caseEstimateCard(payload).document;
    for (const doc of [customer, staff]) {
      expect(doc.schedule.filter((row) => row.value.includes('오전 8시'))).toMatchObject([
        { label: '짐 맡기는 날' },
      ]);
      expect(doc.schedule.filter((row) => row.value.includes('오후 3시 이후'))).toMatchObject([
        { label: '짐 받는 날' },
      ]);
    }
    setStorage(data, false);
    const day = prepareIntake(data, contact).payload;
    expect(day.deliveryTime).toBeUndefined();
    expect(day.pickupTime).toBe(size === truck ? times.pickupTime : undefined);
    expect(day).not.toHaveProperty('serviceDrafts');
    setStorage(data, true);
    expect(data).toMatchObject(times);
  },
);

it('asks only for added items and reopens the whole selection on return without changing old answers', () => {
  const saved = { ...washer, install: true };
  const desk: InventoryItem = { name: '책상', description: '책상(1600)', count: 1 };
  const inventory = [saved, desk];
  const data = { size: '11~20평', type: '일반이사', inventory };
  const draft = structuredClone(inventory);
  expect(workEditorRows({ estimate: data, draft })).toEqual([desk]);
  expect(workEditorRows({ estimate: data, draft, revisiting: true })).toEqual(draft);
  answerRemainingWork(data, 'unsure');
  expect(saved).toEqual({ ...washer, install: true });
  expect(desk.disassemblyStatus).toBe('unsure');
  expect(desk.installationStatus).toBeUndefined();
  expect(workEditorRows({ estimate: data, draft })).toHaveLength(2);
  expect(
    workEditorRows({ estimate: { ...data, size: truck, type: '단순 운송' }, draft, revisiting: true }),
  ).toEqual([]);
});
