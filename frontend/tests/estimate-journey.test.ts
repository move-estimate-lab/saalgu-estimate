import { editDestination } from '../src/features/navigation/services/edit-destination';
import {
  stage,
  editCommand,
  storedStage,
  nextQuestion,
  previousQuestion,
} from '../src/features/navigation/model/stages';
import { inventoryAfterServiceEdit } from '../src/entities/inventory/model/packing-check';
import { resumeEstimate, suspendEstimate } from '../src/features/navigation/model/estimate-history';
import { firstIncompleteQuestion, householdVisit } from '../src/features/navigation/services/question-completion';
import { describe, expect, it } from 'vitest';
import { truck } from '@move-estimate-lab/quote-domain';
import { canVisitVan, precedingVanStep, vanSteps } from '../src/features/navigation/model/van-stages';
import { resumeQuestion } from '../src/features/draft/services/resume-question';
import { nextQuestionAction } from '../src/features/navigation/services/advance-question';
import {
  afterVanConditions,
  afterVanSchedule,
  nextVanTripQuestion,
  afterVanStop,
  resumeVanStep,
  vanVisitRecovery,
} from '../src/features/navigation/services/van-journey';

const packed = { size: '11~20평', type: '포장이사', dateDeferred: true, staff: '필요해요' };
const ready = { ...packed, originPending: true, pending: true };
const van = { size: truck, type: '단순 운송', a0: '출발지', a1: '도착지' };

describe('견적 단계와 저장된 방문의 계약', () => {
  it('집과 용달을 바꾸면 기존 약속과 이미 답한 장소를 유지한다', () => {
    const changed = { ...packed, a0: '출발', detail0: '201호', a1: '도착', detail1: '503호' };
    expect(householdVisit(changed, stage.origin)).toEqual({ step: stage.origin, placePhase: 'floor' });
    const from = { ...changed, f0: '2', way0: '계단' };
    expect(householdVisit(from, stage.origin)).toEqual({ step: stage.destination, placePhase: 'floor' });
    expect(householdVisit({ ...from, pending: true }, stage.origin)).toEqual({ step: stage.packingInventory });
    const trip = { ...van, dateDeferred: true };
    expect(nextVanTripQuestion(van)).toBe('schedule');
    expect(nextVanTripQuestion(trip)).toBe('pickupTime');
    expect(nextVanTripQuestion({ ...trip, pickupTime: '' })).toBe('ride');
    expect(nextVanTripQuestion({ ...trip, pickupTime: '9시', rideRequested: false })).toBe('review');
  });

  it('이사 방식 변경으로 생긴 짐 질문과 일부러 미룬 답을 구별한다', () => {
    const normal = { ...ready, type: '일반이사' };
    expect(inventoryAfterServiceEdit(normal, ready)).toBe('cargo');
    expect(inventoryAfterServiceEdit(normal, { ...ready, inventoryDeferred: true })).toBeNull();
    expect(inventoryAfterServiceEdit(ready, { ...ready, staff: '필요 없어요' })).toBeNull();
    const desk = { inventory: [{name:'책상', count:1}] };
    expect(inventoryAfterServiceEdit(normal, { ...ready, ...desk })).toBe('largeItemStatus');
    expect(inventoryAfterServiceEdit(normal, { ...ready, ...desk, largeItemStatus: '목록이 전부예요' })).toBe('looseItemStatus');
    expect(inventoryAfterServiceEdit(normal, { ...ready, ...desk, largeItemStatus: '목록이 전부예요', looseItemStatus: '없어요' })).toBeNull();
    expect(inventoryAfterServiceEdit(ready, { ...normal, ...desk })).toBeNull();
    expect(inventoryAfterServiceEdit(ready, van)).toBeNull();
  });

  it('새로고침과 여러 단계 이동에도 원래 견적과 새 견적의 답이 섞이지 않는다', () => {
    const pages = { start: {parent: null}, quote: {parent:'start'}, van: {parent:'quote',beginsEstimate:true}, time: {parent:'van'} };
    suspendEstimate(pages,'quote',ready);
    const restored = JSON.parse(JSON.stringify(pages));
    expect(resumeEstimate({pages:restored,from:'time',to:'van',current:van})).toBeUndefined();
    expect(resumeEstimate({pages:restored,from:'time',to:'start',current:van})).toEqual(ready);
    expect(resumeEstimate({pages:restored,from:'quote',to:'time',current:ready})).toEqual(van);
    expect(resumeEstimate({pages:restored,from:'van',to:'quote',current:van})).toEqual(ready);
  });

  it('새 질문이 추가돼도 기존 저장본과 수정 버튼이 가리키는 단계 ID는 유지한다', () => {
    expect(stage).toMatchObject({
      size: 0,
      plan: 1,
      origin: 2,
      destination: 3,
      legacyContact: 4,
      review: 5,
      receipt: 6,
    });
    const ids = Object.values(stage);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('포장이사는 출발지와 도착지를 거쳐 견적 확인으로 진행하고 같은 순서로 돌아간다', () => {
    const order = [stage.size, stage.plan, stage.origin, stage.destination, stage.packingInventory, stage.review];
    for (const [i, id] of order.entries()) {
      expect(nextQuestion(id, true)).toBe(order[i + 1]);
      expect(previousQuestion(id, true)).toBe(order[i - 1]);
    }
    expect(resumeQuestion(ready, { step: stage.packingInventory }).step).toBe(stage.packingInventory);
    expect(nextQuestionAction(ready, { step: stage.packingInventory }, '')).toMatchObject({kind: 'route', step: stage.review});
    for (const type of ['일반이사', '반포장이사', '상담 후 결정']) {
      expect(nextQuestionAction({ ...ready, type }, { step: stage.destination }, '')).toMatchObject({
        kind: 'route', step: stage.packingInventory,
      });
    }
    expect(firstIncompleteQuestion(packed)).toBe(stage.origin);
    expect(nextQuestionAction(ready, { step: stage.destination }, '')).toMatchObject({
      kind: 'route',
      step: stage.packingInventory,
    });
    expect(nextQuestionAction(ready, { step: stage.review }, '')).toEqual({ kind: 'contact' });
    expect(nextQuestionAction(ready, { step: stage.review, contacting: true }, '')).toEqual({
      kind: 'submit',
    });
  });
  it('예전 연락처 단계 4는 검토로 복원하지만 저장된 초안은 미완료 질문을 건너뛰지 않는다', () => {
    expect(storedStage(4)).toBe(stage.review);
    expect(nextQuestion(stage.legacyContact)).toBe(stage.review);
    expect(resumeQuestion(ready, { step: 4 }).step).toBe(stage.review);
    expect(resumeQuestion(packed, { step: 4 }).step).toBe(stage.origin);
    expect(resumeQuestion(ready, { step: 99 }).step).toBe(stage.review);
    expect(storedStage(99)).toBeUndefined();
    expect(nextQuestion(stage.receipt)).toBeUndefined();
  });
  it('운반 방식과 도착지 상태가 바뀌면 복원과 뒤로 가기가 같은 운반 질문을 건너뛴다', () => {
    expect(canVisitVan(van, 'loading')).toBe(false);
    expect(precedingVanStep(van, 'cargo')).toBe('scope');
    expect(resumeVanStep(van, 'loading')).toBe('');
    const household = { ...van, type: '포장이사', pending: true };
    expect(canVisitVan(household, 'unloading')).toBe(false);
    expect(precedingVanStep(household, 'cargo')).toBe('loading');
    expect(resumeVanStep(household, 'unloading')).toBe('loading');
  });
  it('이전 버전의 용달 방문, 열려 있는 패널, 명시적으로 일반 흐름을 선택한 편집을 구분한다', () => {
    const incomplete = { size: truck };
    expect(vanVisitRecovery(incomplete, {}, stage.plan)).toEqual({ kind: 'enter', step: 'origin' });
    expect(vanVisitRecovery(incomplete, { overlay: 'call' }, stage.plan)).toEqual({ kind: 'none' });
    expect(vanVisitRecovery(incomplete, { vanStep: '' }, stage.plan)).toEqual({ kind: 'none' });
    expect(vanVisitRecovery(incomplete, { vanStep: 'missing' }, stage.plan)).toEqual({
      kind: 'enter',
      step: 'origin',
    });
    expect(vanVisitRecovery(incomplete, { vanStep: 'destination' }, stage.destination)).toEqual({
      kind: 'keep',
      step: 'destination',
    });
    expect(vanVisitRecovery(van, { vanStep: 'schedule' }, stage.receipt)).toEqual({ kind: 'none' });
  });
  it('용달 주소는 한 곳씩 진행하고 운반 도움을 먼저 골랐거나 수정을 마치면 알맞은 질문으로 돌아간다', () => {
    expect(afterVanStop(van, {}, 0)).toMatchObject({ kind: 'visit', step: 'destination' });
    expect(afterVanStop(van, {}, 1)).toMatchObject({ kind: 'visit', step: 'scope' });
    expect(afterVanStop(van, { scopeChosenEarly: true }, 1)).toMatchObject({
      kind: 'visit',
      step: 'cargo',
    });
    expect(afterVanStop(van, { resumeAfterChange: 'scope' }, 0)).toEqual({
      kind: 'return',
      step: 'scope',
    });
    expect(afterVanConditions(van, { vanStep: 'scope', resumeAfterChange: 'schedule' })).toEqual({
      kind: 'return',
      step: 'schedule',
    });
    expect(afterVanSchedule({ ...van, a0: '' })).toMatchObject({ kind: 'visit', step: 'origin' });
    expect(afterVanSchedule(van)).toEqual({ kind: 'route', step: stage.review });
    expect(Object.values(vanSteps).every((def) => storedStage(def.page) === def.page)).toBe(true);
  });
});

it('editing from the quote or a previous answer returns to the intended stop question', () => {
  const request = { currentStage: stage.review, van: false, fromAnswer: false };
  for (const target of [stage.origin, stage.destination]) {
    const action = editCommand(target);
    expect(editDestination({ ...request, action })).toMatchObject({ target, placePhase: 'search' });
    expect(editDestination({ ...request, action, fromAnswer: true })).toMatchObject({ target, placePhase: 'carry' });
  }
  expect(editDestination({ ...request, action: 'originExtras' })).toMatchObject({
    target: stage.origin, placePhase: 'carryDetails', edit: { carryDetailsOnly: true },
  });
});
