import { planQuestionView } from './adapter/plan-question';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { servicesState } from '../navigation/model/question-state';
import { planQuestion } from './services/question';
import { stage } from '../navigation/model/stages';
import { onVanStep } from '../navigation/van-navigation';
import { truck } from '@move-estimate-lab/quote-domain';
import { pickupError } from '../../entities/schedule/services/storage';
import { planReady } from '../../entities/plan/model/conditions';
import { d } from '../estimate/model/draft';
import { questionFlow } from '../navigation/model/question-flow';

function storageNextLabel(data) {
  if (pickupError(data)) return '보관 날짜 확인하기';
  if (questionFlow.edit?.dateOnly) return '일정 저장하기';
  const next = onVanStep('schedule') ? '견적 확인하기' : '출발지 입력하기';
  if (planReady(data)) return questionFlow.edit ? '수정 저장하기' : next;
  return data.storagePeriod?.trim()
    ? questionFlow.edit
      ? '수정 내용 저장'
      : next
    : '날짜는 나중에';
}

function editingServiceOnly() {
  return questionFlow.step === stage.plan && !!questionFlow.edit?.serviceOnly && d.size !== truck;
}

export { editingServiceOnly, storageNextLabel };

export function currentPlanQuestion() {
  if (questionFlow.edit?.dateOnly) return 'schedule';
  return planQuestion(d, {
    serviceOnly: editingServiceOnly(),
    editing: Boolean(questionFlow.edit),
    choosingHelp: questionFlow.choosingHelp,
    choosingCargo: servicesState.choosingCargo,
    choosingService: servicesState.choosingService,
  });
}

export function currentPlanView() {
  return planQuestionView({
    estimate: d,
    question: currentPlanQuestion(),
    serviceOnly: editingServiceOnly(),
    dateOnly: !!questionFlow.edit?.dateOnly,
    editing: !!questionFlow.edit,
    vanSchedule: onVanStep('schedule'),
    storageLabel: hasStorage(d) ? storageNextLabel(d) : '',
  });
}
