import { truck } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { availableWork } from '../../../entities/inventory/model/handling';
import { isHouseholdPacking } from '../../../entities/inventory/model/packing-check';
import { tripText } from '../../../entities/schedule/model/requested-time';
import { stage, stopForStage, type EstimateStage } from '../../navigation/model/stages';
import { vanSteps } from '../../navigation/model/van-stages';
import { scheduleReplies } from '../model/schedule-turns';
import { stopTurn } from '../model/stop-turns';

interface Visit {
  stage: EstimateStage;
  reply?: string;
  vanStep?: keyof typeof vanSteps;
  phase?: Parameters<typeof stopTurn>[2];
  plan?: string;
  routeEdit?: boolean;
  editing?: boolean;
  trip?: boolean;
  contact?: 'consultation' | 'booking';
}

interface Question {
  turn?: string;
  progress: { step: string; title: string; part?: number };
}

function cargoQuestion(data: EstimateForm, visit: Visit): Question {
  const progress = { step: 'cargo', title: '옮길 짐' };
  if (visit.reply === 'itemWork' || visit.reply === 'reviewItemWork') {
    if (availableWork(data).length)
      return { turn: 'itemWork', progress: { step: 'cargo', title: '추가 작업', part: 2 } };
  }
  if (!visit.vanStep && isHouseholdPacking(data)) {
    if (visit.reply === 'largeItemStatus')
      return { turn: 'largeItemStatus', progress: { step: 'cargo', title: '큰 짐', part: 1 } };
    // A previous release used a separate box count step.
    if (visit.reply === 'looseItemStatus' || visit.reply === 'boxCount')
      return { turn: 'looseItemStatus', progress: { step: 'cargo', title: '잔짐', part: 3 } };
  }
  return { turn: 'cargo', progress };
}

function scheduleQuestion(data: EstimateForm, visit: Visit): Question {
  const storage = hasStorage(data);
  const answer = scheduleReplies.find((item) => item.field === visit.reply);
  if (answer && tripText.active(data).includes(answer.field))
    return { turn: answer.field, progress: answer.progress };
  if (visit.vanStep === 'schedule' && visit.reply === 'ride')
    return { turn: 'ride', progress: { step: 'schedule', title: '동승 여부', part: 5 } };
  if (storage) {
    const pickup = visit.reply === 'pickupDate';
    return {
      turn: pickup ? 'pickupDate' : 'storeDate',
      progress: { step: 'schedule', title: '보관 일정', part: pickup ? 2 : 1 },
    };
  }
  return { turn: 'schedule', progress: { step: 'schedule', title: '이사 일정' } };
}

function identify(data: EstimateForm, visit: Visit): Question {
  const van = visit.vanStep;
  if (visit.stage === stage.size) return { turn: 'size', progress: { step: 'size', title: '집 크기' } };
  if (visit.stage === stage.packingInventory || van === 'cargo') return cargoQuestion(data, visit);
  if (visit.stage === stage.review || visit.stage === stage.receipt || visit.stage === stage.legacyContact) {
    return {
      progress: {
        step: 'review',
        title: visit.contact === 'booking' ? '예약 신청' : visit.contact ? '상담 신청' : '예상 견적',
      },
    };
  }
  if (visit.trip) return { progress: { step: 'schedule', title: '운송 일정' } };
  const index = stopForStage(visit.stage);
  if (index !== undefined && visit.phase) {
    const prompt = stopTurn(data, index, visit.phase, Boolean(visit.editing));
    const step = van ? vanSteps[van].progress : index ? 'destination' : 'origin';
    const part =
      van === 'loading' || van === 'unloading'
        ? (van === 'loading' ? 1 : 4) + Number(prompt.part >= 2)
        : prompt.part;
    const title = visit.routeEdit ? (index ? '도착지 주소' : '출발지 주소') : prompt.title;
    return { turn: prompt.id, progress: { step, part, title } };
  }
  if (van === 'scope') return { turn: 'scope', progress: { step: 'service', title: vanSteps.scope.title } };
  if (van === 'schedule' || visit.plan === 'schedule' || (hasStorage(data) && tripText.isField(visit.reply)))
    return scheduleQuestion(data, visit);
  if (visit.plan === 'inventory') return { turn: 'cargo', progress: { step: 'cargo', title: '옮길 짐' } };
  if (visit.plan === 'help' || visit.plan === 'kitchen')
    return {
      turn: visit.plan,
      progress: { step: 'service', title: visit.plan === 'help' ? '운반 도움' : '포장 범위', part: 2 },
    };
  return {
    turn: visit.plan,
    progress: { step: 'service', title: data.size === truck ? '운반 방식' : '이사 방식' },
  };
}

// The restored title, the progress bar and the active chat must describe
// the same visit. A document or editor has a title but no live reply.
export function activeQuestion(data: EstimateForm, visit: Visit): Question {
  const question = identify(data, visit);
  return visit.editing ? { progress: question.progress } : question;
}
