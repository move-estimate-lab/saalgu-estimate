import { expect, it } from 'vitest';
import { helpAvailable, truck } from '@move-estimate-lab/quote-domain';
import { dialConditions, stopChoices, stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { stopPrompts } from '../src/entities/address/model/stop-prompts';
import { stopAnswers } from '../src/entities/address/services/answers';
import { stopQuestion } from '../src/entities/address/services/stop-question';
import { estimateChecks } from '../src/entities/estimate/services/follow-up';
import { preparationOverview } from '../src/features/consultation/preparation';
import { answerSheet, answerSheetCommand } from '../src/features/conversation/model/answer-sheet';
import { createAnswerDraft } from '../src/features/conversation/model/answer-draft';
import { questionView } from '../src/features/conversation/adapter/question-view';
import { activeQuestion } from '../src/features/conversation/services/active-question';
import { deviceDraft } from '../src/features/draft/adapter/device-draft';
import { resumeQuestion } from '../src/features/draft/services/resume-question';
import { nextQuestionAction } from '../src/features/navigation/services/advance-question';
import { stage, stageForStop } from '../src/features/navigation/model/stages';
import { caseSectionView, currentSection } from '../src/features/staff/model/case-section';
import { reviewRows } from '../src/features/staff/adapter/review-checks';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';

const base = {
  size: '11~20평',
  type: '일반이사',
  dateDeferred: true,
  a0: '가상로 1',
  a1: '가상로 2',
  way0: '계단',
  way1: '계단',
  f0: '2',
  f1: '3',
};

it('등록한 모든 장소 질문은 두 주소에서 서버의 선택지와 일치하고 각자 자기 수정 패널을 연다', () => {
  const ids = new Set();
  for (const field of stopChoices.fields) {
    for (const index of stopNumbers) {
      const prompt = stopPrompts.entries.find((item) => item.index === index && item.field === field)!;
      expect(ids.has(prompt.id)).toBe(false);
      ids.add(prompt.id);
      expect(prompt.options.map((option) => option.value).sort()).toEqual([...stopChoices.options(field)].sort());
      expect(stopPrompts.history.fromTurn(prompt.id)).toBe(prompt);
      const command = answerSheetCommand(prompt.edit.action);
      expect(answerSheet(command!)).toMatchObject({ kind: 'stopChoice', prompt });
    }
  }
});

it('단계와 질문을 복원하고 미정도 받은 답으로 처리한다. 이전 답 수정은 적용 전까지 원본에 닿지 않는다', () => {
  for (const index of stopNumbers) {
    const data = { ...base };
    const previous = stopPrompts.next(data, index)!;
    const position = { step: stageForStop(index), placePhase: previous.phase };
    const archived = deviceDraft.archived({ source: data, position, price: {} });
    const visit = deviceDraft.position(archived);
    const restored = deviceDraft.answers(archived);
    const phase = stopQuestion({ estimate: restored, index, visit });
    const current = activeQuestion(restored, { stage: position.step, phase });
    expect(current.turn).toBe(previous.id);
    const prompt = questionView(restored, { id: current.turn!, van: false })!.current.choice!.prompt;
    expect(stopAnswers.choice(restored, prompt, '미정')).toBe(true);
    expect(stopPrompts.next(restored, index)).toBeUndefined();
    const changed = createAnswerDraft(answerSheet(prompt.edit.action)!, restored);
    expect(stopAnswers.choice(changed.data, prompt.editor, '한 팀')).toBe(false);
    expect(stopAnswers.choice(changed.data, prompt.editor, '2명 이상')).toBe(true);
    expect(stopPrompts.view(restored, prompt).value).toBe('미정');
    expect(stopPrompts.view(changed.data, prompt).value).toBe('2명 이상');
    expect(estimateChecks(changed.data).some((row) => row.stop === index && row.code === 'helpers')).toBe(false);
  }
});

it('용달에서 먼저 답한 도움은 운반 방법을 보류해도 한쪽씩 보완하고 상담사에게 전달한다', () => {
  const data = {
    ...base,
    size: truck,
    helpers0: helpAvailable,
    helpers1: helpAvailable,
    way0: '상담 후 결정',
    way1: '상담 후 결정',
    n1: '현관에서 만나요',
  };
  expect(stopPrompts.next(data, 0)).toBeUndefined();
  const contact = preparationOverview(data).tasks.find((task) => task.label.includes('출발지에서 함께'))!;
  const sheet = answerSheet(contact.target);
  if (sheet?.kind !== 'stopChoice') throw new Error('인원을 선택할 수 없습니다');
  const customer = createAnswerDraft(sheet, data);
  const staff = structuredClone(data);
  const staffPrompt = stopPrompts.applicable(staff, 0, 'edit').find((item) => item.field === 'helpers')!;
  expect(stopAnswers.choice(customer.data, sheet.prompt.editor, '1명')).toBe(true);
  expect(stopAnswers.choice(staff, staffPrompt.editor, '1명')).toBe(true);
  expect(customer.data).toEqual(staff);
  expect(customer.data).toMatchObject({ ...data, helpers0: '1명' });
  const shared = dialConditions(customer.data);
  const ids = reviewRows(followUpChecklist(shared, [])).map((row) => row.id);
  expect(ids).toContain('@helperCount1');
  expect(ids).not.toContain('@helperCount0');
  expect(shared.n1).toBe(data.n1);
  expect(shared.helpers0).toBe('1명');
  expect(data.helpers0).toBe(helpAvailable);
});

it('상담 전 견적의 질문을 눌러도 상담 후에 사라진 답을 바로 복원하지 않는다', () => {
  const prompt = stopPrompts.applicable(base, 0, 'edit').find((item) => item.field === 'helpers')!;
  const section = { kind: 'stopChoice', prompt } as const;
  expect(caseSectionView(currentSection(section, base)).title).toBe('출발지 운반 인원');
  const packed = { ...base, type: '포장이사' };
  expect(currentSection(section, packed)).toEqual({ kind: 'transport', index: 0 });
});

it('주소를 바꿔도 쓰던 답과 이미 본 견적은 복구하며 다음 진행은 새 건물 조건을 확인한다', () => {
  const changed = { ...base, f0: '', way0: '', inventoryDeferred: true };
  const active = { step: stage.destination, placePhase: 'carryNote', chatNote: '입력 중' };
  expect(resumeQuestion(changed, active).step).toBe(stage.destination);
  const saved = deviceDraft.archived({ source: changed, position: { step: stage.review }, price: {} });
  expect(resumeQuestion(changed, deviceDraft.position(saved)).step).toBe(stage.review);
  expect(nextQuestionAction(changed, { step: stage.review }, '')).toMatchObject({
    kind: 'missing-answer',
    stop: 0,
    stopCommand: 'editFloor0',
  });
  expect(resumeQuestion(changed, {}).step).toBe(stage.origin);
  expect(resumeQuestion(changed, { step: stage.review, contacting: true }).step).toBe(stage.origin);
});
