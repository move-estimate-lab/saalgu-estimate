import { isGroundFloor, names } from '@move-estimate-lab/quote-domain';
import { transportAnswer } from '../../../entities/address/model/lift-access';
import { floor as floorLabel, unitAddress } from '../../../entities/address/model/place';
import { stopPrompts } from '../../../entities/address/model/stop-prompts';
import { carryDetailsTitle } from '../../../entities/address/model/transport-options';
import type { stopQuestion } from '../../../entities/address/services/stop-question';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import type { Turn } from './turn';

type Phase = ReturnType<typeof stopQuestion>;

const prompts = {
  address: { title: '주소', action: 'editStreet', part: 0 },
  unit: { title: '상세주소', action: 'chatUnit', part: 1 },
  floor: { title: '층수', action: 'editFloor', part: 1 },
  carry: { title: '운반 방식', action: 'transport', part: 2 },
  note: { title: '운반 메모', action: 'chatNote', part: 3 },
} as const;

export function stopTurn(data: EstimateForm, index: StopNumber, phase: Phase, editing: boolean) {
  const place = names[index];
  if (phase === 'pending' || phase === 'handoff') return { title: place + ' 확인', part: 3 };
  if (stopPrompts.history.isPhase(phase)) {
    const prompt = stopPrompts.history.visit(data, index, phase);
    const title = editing && phase === 'carryDetails' ? carryDetailsTitle(data, index) : prompt?.edit.label;
    return { id: prompt?.id ?? 'note' + index, title: title ?? place + ' 운반 메모', part: 3 };
  }
  const key =
    phase === 'search' ? 'address' : phase === 'vanUnit' ? 'unit' : phase === 'carryNote' ? 'note' : phase;
  const prompt = prompts[key];
  const title = key === 'address' ? place : place + ' ' + prompt.title;
  return { id: key + index, title, part: prompt.part };
}

// A van collects both locations before asking who carries the items.
// The grouping is explicit so adding a location answer cannot move a
// different question to the loading/unloading part of the conversation.
export function stopTurns(data: EstimateForm, index: StopNumber) {
  const place = names[index];
  function turn(key: keyof typeof prompts, question: string, answer: string | undefined): Turn {
    const prompt = prompts[key];
    return {
      id: key + index,
      question,
      answer,
      edit: { action: prompt.action + index, label: place + ' ' + prompt.title },
    };
  }
  const street = data[`a${index}`];
  const pending = index ? data.pending : data.originPending;
  const floor = data[`f${index}`];
  const note = data[`n${index}`];
  return {
    location: [
      turn(
        'address',
        index ? '어디로 옮기세요?' : '어디에서 출발하세요?',
        street || (pending ? '나중에 입력할게요' : undefined),
      ),
      turn('unit', place + ' 상세주소를 알려주세요.', unitAddress.text(data, index)),
    ],
    carrying: [
      turn(
        'floor',
        place + '는 몇 층인가요?',
        floor ? floorLabel(floor) : data[`skip${index}`] ? '층수 미정' : undefined,
      ),
      turn(
        'carry',
        isGroundFloor(data, index) ? place + '에서 계단을 지나나요?' : place + ' 짐은 어떻게 옮길까요?',
        transportAnswer(data, index),
      ),
      ...stopPrompts.applicable(data, index).map((prompt): Turn => {
        const choice = stopPrompts.view(data, prompt);
        return { id: prompt.id, question: prompt.question, edit: prompt.edit, answer: choice.summary, choice };
      }),
      turn('note', place + '에서 기사님께 전할 말이 있나요?', note === '' ? '없어요' : note),
    ],
  };
}
