import { customerPhotoSession } from '../src/features/inventory/customer-photos';
import { beginPhoto, createPhotoSession, finishPhoto } from '../src/features/inventory/photo-session';
import { clearPhotos, rememberPhotos, restorePhotos } from '../src/features/inventory/model/photos';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { addChosenItem, addManualItem, draftQuantity } from '../src/features/inventory/model/items';
import { itemQuantity } from '../src/entities/inventory/model/quantity';
import { expect, test } from 'vitest';
import { truck, quoteConditions } from '@move-estimate-lab/quote-domain';
import { createInventoryDraft } from '../src/features/inventory/model/editor';
import { inlineEditorView, panelEditorView } from '../src/features/inventory/model/editor-view';
import type { InventoryTarget } from '../src/entities/inventory/model/types';

const openDraft = (target: InventoryTarget, mirror?: InventoryTarget) =>
  createInventoryDraft({ target, attachments: createPhotoSession(), mirror });

test('cancel and reopen a panel edit without changing either estimate', () => {
  const page = { size: truck, cargo: '원래 메모', inventory: [{ name: '세탁기', count: 1 }] };
  const callback = structuredClone(page);
  const cancelled = openDraft(callback, page);
  cancelled.state.itemDraft[0].count = 3;
  cancelled.editMemo(' 새 메모 ');
  expect(inlineEditorView(page).items[0].count).toBe(1);
  expect(panelEditorView(cancelled, 'consultation').items[0].count).toBe(3);
  cancelled.dispose();
  const current = openDraft(callback, page);
  expect(current.state.cargoDraft).toBe('원래 메모');
  expect(current.state.itemDraft[0].count).toBe(1);
  current.state.itemDraft[0].count = 2;
  current.editMemo(' 새 메모 ');
  expect(current.commit()).toBe(true);
  expect(cancelled.commit()).toBe(false);
  expect(callback.cargo).toBe('새 메모');
  expect(page.cargo).toBe('원래 메모');
  expect(page.inventory[0].count).toBe(1);

  const synced = openDraft(callback, page);
  synced.setSync(true);
  synced.commit();
  expect(page).toEqual(callback);
  callback.inventory[0].count = 5;
  expect(page.inventory[0].count).toBe(2);
});

test('restored text counts add numerically and respect the same per-row limit', () => {
  const items = [{ name: '책상', count: '2', source: '직접 입력' }];
  expect(itemQuantity.step(items[0].count, 1)).toBe(3);
  addManualItem(items, '책상', 3);
  expect(draftQuantity(items, '책상')).toBe(5);
  const selected = [{ name: '세탁기', description: '드럼세탁기', count: '198', source: '직접 입력' }];
  addChosenItem(selected, '세탁기', { specification: '드럼세탁기' });
  expect(selected[0].count).toBe(itemQuantity.max);
  addChosenItem(selected, '세탁기', { specification: '드럼세탁기' });
  expect(selected).toHaveLength(2);
  expect(draftQuantity(selected, '세탁기')).toBe(200);
});

test('a staff photo job and its cleanup leave the customer attachments, consent and jobs intact', () => {
  const customer = customerPhotoSession;
  const original = 'data:image/jpeg;base64,customer';
  customer.pictures = [original];
  customer.attachPictures = true;
  const file = {} as File;
  const intakeTask = beginPhoto(customer, file)!;
  try {
    const staff = createPhotoSession();
    expect(staff.pictures).toEqual([]);
    const staffTask = beginPhoto(staff, file)!;
    staff.pictures.push('data:image/jpeg;base64,staff');
    clearPhotos(staff);
    expect(staffTask.signal.aborted).toBe(true);
    expect(finishPhoto(staff, staffTask, file)).toBe(false);
    expect(staff.retryFile).toBeNull();
    expect(intakeTask.signal.aborted).toBe(false);
    expect(customer.pictures).toEqual([original]);
    expect(customer.attachPictures).toBe(true);
  } finally {
    clearPhotos(customer);
  }
});

test('cancel restores consent with its original photos and applying a callback edit keeps its new photos', () => {
  const target = { size: truck, inventory: [] };
  const original = 'data:image/jpeg;base64,first';
  const next = 'data:image/jpeg;base64,second';
  customerPhotoSession.pictures = [original];
  customerPhotoSession.attachPictures = true;
  try {
    const first = createInventoryDraft({ target, attachments: customerPhotoSession });
    first.photos.pictures = [next];
    first.photos.attachPictures = false;
    const analysis = beginPhoto(first.photos, {} as File)!;
    expect(first.commit()).toBe(false);
    expect(customerPhotoSession.pictures).toEqual([original]);
    expect(customerPhotoSession.attachPictures).toBe(true);
    const second = createInventoryDraft({ target, attachments: customerPhotoSession });
    second.photos.pictures.push(next);
    second.photos.attachPictures = false;
    expect(second.commit()).toBe(true);
    second.dispose();
    first.dispose();
    expect(analysis.signal.aborted).toBe(true);
    expect(finishPhoto(first.photos, analysis, null)).toBe(false);
    expect(first.commit()).toBe(false);
    expect(customerPhotoSession.pictures).toEqual([original, next]);
    expect(customerPhotoSession.attachPictures).toBe(false);
  } finally {
    clearPhotos();
  }
});

test('the row limit allows increasing an existing quantity but rejects a new row', () => {
  const items = Array.from({ length: estimateLimits.inventory.maxItems }, () => ({
    name: '상자',
    count: 1,
    source: '직접 입력',
  }));
  expect(addManualItem(items, '상자', 1)).toBe(0);
  expect(items[0].count).toBe(2);
  expect(addManualItem(items, '기타', 1, '새 품목')).toBeNull();
  expect(addChosenItem(items, '세탁기', { specification: '드럼형' })).toBeNull();
  expect(items).toHaveLength(estimateLimits.inventory.maxItems);
});

test('large items and loose belongings are independent answers committed together', () => {
  const main = { size: '11~20평', type: '포장이사', inventory: [{ name: '책상', count: 1 }] };
  const callback = structuredClone(main);
  let draft = openDraft(callback);
  let packingDraft = draft.packing;
  expect(packingDraft.advanceSave()).toBe(true);
  expect(packingDraft.question()).toBe('largeItemStatus');
  expect(packingDraft.advanceSave('largeItemStatus', '목록이 전부예요')).toBe(true);
  expect(packingDraft.question()).toBe('looseItemStatus');
  expect(packingDraft.advanceSave('largeItemStatus', '나중에 확인')).toBe(true);
  expect(packingDraft.read().looseItemStatus).toBeUndefined();
  // Cancel before answering the second question.
  draft.dispose();
  draft = openDraft(callback, main);
  packingDraft = draft.packing;
  expect(packingDraft.read().largeItemStatus).toBeUndefined();
  packingDraft.answer('largeItemStatus', '나중에 확인');
  expect(packingDraft.advanceSave()).toBe(true);
  expect(packingDraft.question()).toBe('looseItemStatus');
  packingDraft.answer('looseItemStatus', '있어요');
  expect(packingDraft.question()).toBe('looseItemStatus');
  packingDraft.setBoxCount(5);
  expect(packingDraft.advanceSave('looseItemStatus', '있어요')).toBe(false);
  draft.commit();
  expect(main).not.toHaveProperty('looseItemStatus');
  draft.dispose();
  draft = openDraft(callback, main);
  packingDraft = draft.packing;
  expect(packingDraft.advanceSave()).toBe(false);
  draft.setSync(true);
  draft.commit();
  expect(main).toMatchObject({ largeItemStatus: '나중에 확인', looseItemStatus: '있어요', looseBoxCount: 5 });
  draft = openDraft(callback);
  draft.packing.answer('looseItemStatus', '없어요');
  draft.commit();
  expect(callback).not.toHaveProperty('looseBoxCount');
  for (const target of [
    { ...main, inventory: [] },
    { ...main, size: truck },
    { ...main, type: '일반이사' },
  ]) {
    const { packing: packingDraft } = openDraft({
      ...target,
      largeItemStatus: undefined,
      looseItemStatus: undefined,
    });
    expect(packingDraft.advanceSave()).toBe(false);
  }
});

test('typing zero, clearing the quantity and correcting it yield three distinct packing answers', () => {
  const estimate = { size: '11~20평', type: '포장이사', looseItemStatus: '있어요', looseBoxCount: 7 };
  let draft = openDraft(estimate);
  const packingDraft = draft.packing;
  packingDraft.setBoxCount(0);
  expect(packingDraft.read().looseItemStatus).toBe('없어요');
  expect(packingDraft.read().looseBoxCount).toBeUndefined();
  expect(estimate.looseBoxCount).toBe(7);
  packingDraft.setBoxCount(undefined);
  expect(packingDraft.read().looseItemStatus).toBe('있어요');
  expect(packingDraft.read().looseBoxCount).toBeUndefined();
  packingDraft.setBoxCount(3);
  draft.commit();
  expect(estimate).toMatchObject({ looseItemStatus: '있어요', looseBoxCount: 3 });
  draft = openDraft(estimate);
  draft.packing.setBoxCount(0);
  draft.commit();
  expect(estimate.looseItemStatus).toBe('없어요');
  expect(estimate).not.toHaveProperty('looseBoxCount');
});

test('다른 견적의 사진은 섞이지 않고 이 탭의 이전 화면으로 돌아갈 때만 복원된다', () => {
  const session = createPhotoSession();
  const previous = { size: '11~20평' };
  session.pictures = ['first'];
  session.attachPictures = true;
  rememberPhotos(previous, session);
  session.pictures.push('second');
  restorePhotos({ size: '21~45평' }, session);
  expect(session.pictures).toEqual([]);
  expect(session.attachPictures).toBe(false);
  restorePhotos(previous, session);
  expect(session.pictures).toEqual(['first']);
  expect(session.attachPictures).toBe(true);
  rememberPhotos(previous, session);
  expect(JSON.stringify(previous)).not.toContain('first');
  restorePhotos(JSON.parse(JSON.stringify(previous)), session);
  expect(session.pictures).toEqual([]);
});

test('짐 메모와 미정 해제가 패널 예상액과 저장 후 같은 조건으로 계산되고 메모 원문은 전송하지 않는다', () => {
  const estimate: InventoryTarget = { size: truck, type: '일반이사', inventoryDeferred: true };
  const attachments = createPhotoSession();
  const draft = createInventoryDraft({ target: estimate, attachments });
  draft.state.itemDraft.push({ name: '책상', count: 2 });
  draft.editMemo(' 메모 원문 ');
  const projected = draft.preview();
  expect(projected).not.toHaveProperty('inventoryDeferred');
  expect(projected.cargo).toBe('메모 원문');
  expect(estimate.inventoryDeferred).toBe(true);
  const input = quoteConditions(projected);
  expect(input.requests).toEqual(['추가 요청']);
  expect(JSON.stringify(input)).not.toContain('메모 원문');
  expect(draft.commit()).toBe(true);
  expect(estimate).toEqual(projected);
  expect(quoteConditions(estimate)).toEqual(input);
  expect(draft.commit()).toBe(false);
});
