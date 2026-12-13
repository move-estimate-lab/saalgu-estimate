import { names } from '@move-estimate-lab/quote-domain';
import {
  stopChoices,
  stopNumbers,
  type StopChoiceField,
  type StopChoiceIntent,
  type StopNumber,
} from '@move-estimate-lab/quote-domain/estimate-record';
import type { StopReviewSubject } from '@move-estimate-lab/quote-domain/intake';
import { preparationHelp, type CheckTip } from '../../estimate/model/preparation-help';
import type { EstimateForm } from '../../estimate/model/form';
import { stopHelperOptions } from './transport-options';

type AnswerOption = { value: string; label: string; summary?: string };
type PromptCopy = {
  title: string;
  ask: (place: string) => string;
  options: readonly AnswerOption[];
  tip?: CheckTip;
  layout?: 'people';
  applyOnSelect?: boolean;
  checkTitle?: string;
  legacy?: { turn: string; phase: 'carryDetails' };
};

const prompts: Record<StopChoiceField, PromptCopy> = {
  helpers: {
    title: '운반 인원',
    ask: (place) => place + '에서 기사님과 함께 짐을 들 분은 몇 명인가요?',
    options: stopHelperOptions,
    tip: preparationHelp.helpers,
    layout: 'people',
    applyOnSelect: true,
    checkTitle: '고객 측 운반 도움',
    legacy: { turn: 'help', phase: 'carryDetails' },
  },
};

// History and edit commands must remain stable even if copy or order changes.
function bind(field: StopChoiceField, index: StopNumber) {
  const copy = prompts[field];
  const place = names[index];
  const options = copy.options.map((option) => ({
    ...option,
    undecided: stopChoices.undecided(field, option.value),
  }));
  return {
    field,
    index,
    options,
    editor: { field, index, intent: 'edit' as const },
    title: copy.title,
    tip: copy.tip,
    layout: copy.layout,
    applyOnSelect: copy.applyOnSelect,
    previousSheet: copy.legacy && field + index,
    id: (copy.legacy?.turn ?? field) + index,
    phase: copy.legacy?.phase ?? (`choice:${field}` as const),
    edit: { action: 'chat' + field[0].toUpperCase() + field.slice(1) + index, label: place + ' ' + copy.title },
    question: copy.ask(place),
  };
}

export type StopPrompt = ReturnType<typeof bind>;
export type StopChoiceEdit = { kind: 'stopChoice'; prompt: StopPrompt };
const entries = stopNumbers.flatMap((index) => stopChoices.fields.map((field) => bind(field, index)));

function at(index: StopNumber, field: StopChoiceField) {
  return entries.find((prompt) => prompt.index === index && prompt.field === field)!;
}

function applicable(data: EstimateForm, index: StopNumber, intent: StopChoiceIntent = 'ask') {
  return entries.filter(
    (prompt) => prompt.index === index && stopChoices.available(data, index, prompt.field, intent),
  );
}

function next(data: EstimateForm, index: StopNumber, after?: StopChoiceField) {
  const field = stopChoices.next(data, index, after);
  return field && at(index, field);
}

function visit(data: EstimateForm, index: StopNumber, phase?: string) {
  const prompt = entries.find((item) => item.index === index && item.phase === phase);
  if (!prompt) return;
  return stopChoices.available(data, index, prompt.field) ? prompt : next(data, index, prompt.field);
}

function selected(data: EstimateForm, prompt: StopPrompt) {
  const value = stopChoices.answer(data, prompt.index, prompt.field);
  return prompt.options.find((option) => option.value === value);
}

function fromAction(action: string) {
  return entries.find((prompt) => prompt.edit.action === action);
}

function fromTurn(turn?: string) {
  return entries.find((prompt) => prompt.id === turn);
}

function isPhase(phase?: string): phase is StopPrompt['phase'] {
  return entries.some((item) => item.phase === phase);
}

function replyTip(data: EstimateForm, turn: string) {
  const prompt = fromTurn(turn);
  if (!prompt || !selected(data, prompt)?.undecided) return;
  if (prompt.index === 1 && selected(data, at(0, prompt.field))?.undecided) return;
  return prompt.tip;
}

function view(data: EstimateForm, prompt: StopPrompt) {
  const option = selected(data, prompt);
  return { prompt, value: option?.value, summary: option?.summary ?? option?.label };
}
export type StopChoiceView = ReturnType<typeof view>;

function checks(data: EstimateForm, index: StopNumber) {
  return stopChoices.fields.flatMap((field) => {
    const review = stopChoices.review(data, index, field);
    if (!review) return [];
    const copy = prompts[field];
    const code: StopReviewSubject = review.subject;
    const detail = code === 'helperCount' ? '고객 측 운반 도움 인원' : (copy.checkTitle ?? copy.title);
    return [{ code, detail, status: review.status === 'missing' ? ('미입력' as const) : ('미정' as const) }];
  });
}

function checkTarget(index: StopNumber, subject: string) {
  // The optional helper count is part of the single shared van response.
  if (subject === 'helperCount' || subject === 'helpers') {
    return { action: at(index, 'helpers').edit.action, label: names[index] + '에서 함께 짐을 들 사람' };
  }
  return entries.find((prompt) => prompt.index === index && prompt.field === subject)?.edit;
}

export const stopPrompts = {
  entries,
  applicable,
  next,
  history: { visit, isPhase, fromTurn },
  view,
  replyTip,
  review: { checks, checkTarget, fromAction },
};
