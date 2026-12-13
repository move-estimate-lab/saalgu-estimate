import { inventoryTurns } from '../../../entities/inventory/model/turns';
import { unknownServiceAnswer } from '../../../entities/plan/model/service-cards';
import { deferredScope, hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { canVisitVan } from '../../navigation/model/van-stages';
import { kitchenPacking } from '../../../entities/plan/model/kitchen-packing';
import { scheduleTurns } from './schedule-turns';
import { breakdownLabel } from '../../../entities/inventory/model/loose-items';
import { workReply } from '../../../entities/inventory/adapter/work-options';
import { inventoryReplyText } from '../../../entities/inventory/model/summary';
import {
  isHouseholdPacking,
  looseQuantityQuestion,
  looseReplyLabel,
  packingReply,
} from '../../../entities/inventory/model/packing-check';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { rideAnswer } from '../../../entities/plan/model/van-trip';
import { vanScopeAnswer } from '../../../entities/plan/model/van-options';

import { stopTurns } from './stop-turns';
import type { Turn } from './turn';

export function estimateThread(d: EstimateForm, van: boolean): Turn[] {
  const size = {
    id: 'size',
    edit: { action: 'edit0', label: '집 크기' },
    question: '지금 집은 몇 평인가요?',
    answer: d.size,
  };
  const scope = {
    id: 'scope',
    edit: { action: van ? 'chatVanScope' : 'editService', label: '이사 방식' },
    question: van ? '짐을 어디까지 직접 옮기세요?' : '어디까지 맡기고 싶으세요?',
    answer: van
      ? vanScopeAnswer(d)
      : deferredScope(d)
        ? unknownServiceAnswer
        : hasStorage(d)
          ? d.storagePacking
          : d.type,
  };
  const kitchen = {
    id: 'kitchen',
    kind: 'condition' as const,
    edit: { action: 'chatKitchen', label: '주방 짐·옷 포장' },
    question: '주방 짐과 옷도 맡길까요?',
    answer: kitchenPacking.applies(d) ? kitchenPacking.summary(d) : undefined,
  };
  const cargo = {
    id: 'cargo',
    edit: { action: 'chatItems', label: '짐 목록' },
    question: '어떤 짐을 옮기세요?',
    answer: inventoryReplyText(d),
  };
  const work = {
    id: 'itemWork',
    question: '추가 작업이 필요한 짐이 있나요?',
    answer: workReply(d),
    edit: { action: inventoryTurns.editWork.command, label: '분해·설치' },
  };
  const origin = stopTurns(d, 0),
    destination = stopTurns(d, 1);
  const schedule = scheduleTurns(d, van);
  if (!van) {
    return [
      size,
      scope,
      kitchen,
      ...schedule,
      ...origin.location,
      ...origin.carrying,
      ...destination.location,
      ...destination.carrying,
      cargo,
      {
        id: 'largeItemStatus',
        question: '추가로 옮길 큰 짐이 있나요?',
        answer:
          isHouseholdPacking(d) && d.inventory?.length && d.largeItemStatus
            ? packingReply('largeItemStatus', d.largeItemStatus)
            : undefined,
        edit: { action: 'largeItems', label: '큰 짐 확인' },
      },
      work,
      {
        id: 'looseItemStatus',
        question: looseQuantityQuestion(d),
        answer:
          isHouseholdPacking(d) && d.looseItemStatus
            ? breakdownLabel(d.looseBreakdown) || looseReplyLabel(d.looseItemStatus, d.looseBoxCount)
            : undefined,
        edit: { action: 'looseItems', label: '잔짐' },
      },
    ];
  }
  return [
    size,
    ...origin.location,
    ...destination.location,
    scope,
    ...(canVisitVan(d, 'loading') ? origin.carrying : []),
    ...(canVisitVan(d, 'unloading') ? destination.carrying : []),
    cargo,
    work,
    ...schedule,
    {
      id: 'ride',
      question: '트럭에 함께 타고 싶으세요?',
      edit: { action: 'chatRide', label: '동승 여부' },
      answer: rideAnswer(d)?.label,
    },
  ];
}
