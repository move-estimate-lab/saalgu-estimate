import { asksHouseholdInventory } from '../../../entities/inventory/model/packing-check';
import {
  stage,
  nextQuestion,
  stopForStage,
  editCommand,
} from '../model/stages';
import { firstIncompleteQuestion } from './question-completion';
import { complete, hasFloor } from '../../../entities/address/model/place';
import { phoneHint, phoneOK } from '../../../entities/contact/model/phone';
import { services } from '../../../entities/plan/model/catalog';
import { needsHelperAnswer, planReady } from '../../../entities/plan/model/conditions';
import { scheduleIssue } from '../../../entities/schedule/services/schedule-validation';

// Decide what a committed answer does before the browser saves, scrolls or changes history.
export function nextQuestionAction(data, { step, edit, contacting }, vanStep, originalSchedule = undefined) {
  if (vanStep === 'destination') return { kind: 'van-address' };
  if (step === stage.plan && edit?.serviceOnly && data.type) return { kind: 'finish-edit' };
  if (step === stage.plan && edit?.fromSchedule) return { kind: 'finish-edit' };
  if (step === stage.plan) {
    const issue = scheduleIssue(data, originalSchedule);
    if (issue) return issue.field === 'pickupDate' ? {kind:'storage-dates'} : {kind:'error', message:issue.message};
  }
  if (step === stage.plan && edit?.dateOnly) return { kind: 'finish-edit' };
  if (step === stage.review) {
    const missing = firstIncompleteQuestion(data);
    if (missing !== stage.review) {
      const stop = stopForStage(missing);
      return {
        kind: 'missing-answer',
        command:
          missing === stage.plan
            ? services[data.type] && !needsHelperAnswer(data) && (data.type !== '포장이사' || data.staff)
              ? 'revisedate'
              : 'editService'
            : editCommand(missing),
        stop,
        stopCommand: stop !== undefined && data['a' + stop]
          ? (hasFloor(data, stop) ? 'transport' : 'editFloor') + stop
          : undefined,
      };
    }
    return { kind: contacting ? 'submit' : 'contact' };
  }
  if (step === stage.plan && !planReady(data))
    return { kind: 'error', message: '이사 날짜와 포장 범위를 확인해 주세요.' };
  if (step === stage.legacyContact && !data.name?.trim())
    return { kind: 'invalid-person', field: 'name', message: '이름을 적어 주세요.' };
  if (step === stage.legacyContact && !phoneOK(data))
    return { kind: 'invalid-person', field: 'phone', message: phoneHint };
  if (edit?.carryDetailsOnly) return { kind: 'finish-edit' };
  const stop = stopForStage(step);
  if (stop !== undefined && !complete(data, stop))
    return { kind: 'error', message: '운반 조건을 확인해 주세요.' };
  const rememberStop = stop === 1 && data.pending ? undefined : stop;
  if (edit) return { kind: 'finish-edit', rememberStop };
  if (vanStep === 'loading' || vanStep === 'unloading') return { kind: 'van-conditions', rememberStop };
  if (vanStep === 'schedule') return { kind: 'van-schedule' };
  const next = nextQuestion(step, asksHouseholdInventory(data));
  return next === undefined ? { kind: 'stay' } : { kind: 'route', step: next, rememberStop };
}
