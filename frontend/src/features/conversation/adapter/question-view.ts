import { replyHelp } from '../model/reply-help';
import { workPrompt } from '../../../entities/inventory/adapter/work-options';
import { largeItemQuestion } from '../../../entities/inventory/model/packing-check';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { names, truck } from '@move-estimate-lab/quote-domain';
import { estimateThread } from '../model/thread';
import type { Turn } from '../model/turn';

// The scope card includes a kitchen default. It is a condition of the
// chosen service, not a second question the customer already answered.
function answeredExchanges(estimate: EstimateForm, turns: Turn[]): Turn[] {
  const result: Turn[] = [];
  for (const turn of turns) {
    if (!turn.answer) continue;
    const previous = result.at(-1);
    if (turn.id === 'kitchen' && turn.edit && previous?.id === 'scope') {
      result[result.length - 1] = { ...previous, included: { label: turn.answer, edit: turn.edit } };
    } else {
      const help = replyHelp(estimate, turn.id);
      result.push(help ? { ...turn, help } : turn);
    }
  }
  return result;
}

export function routeInQuestion(position: { id?: string; van: boolean }) {
  return position.van && position.id === 'scope';
}

// Keep the two actual address exchanges together above the van choices.
// Each reply opens the stop editor so a unit can be corrected with its street.
function routeReplies(estimate: EstimateForm, turns: Turn[]): Turn[] {
  return ([0, 1] as const).map((index) => {
    const original = turns.find((turn) => turn.id === 'address' + index)!;
    const pending = index ? estimate.pending : estimate.originPending;
    const street = !pending && (estimate[`a${index}`] || String(estimate[`site${index}`]?.name ?? ''));
    return {
      ...original,
      edit: { action: 'editRouteStop' + index, label: names[index] + ' 주소' },
      answer: street || '주소 미정',
      stop: {
        label: names[index],
        unit: street ? turns.find((turn) => turn.id === 'unit' + index)?.answer : undefined,
      },
    };
  });
}

export function questionView(
  estimate: EstimateForm,
  position: { id: string; van: boolean; reviewingWork?: boolean },
) {
  const { id, van } = position;
  const turns = estimateThread(estimate, van);
  const index = turns.findIndex((turn) => turn.id === id);
  if (index < 0) return;
  const route = routeInQuestion(position) ? routeReplies(estimate, turns) : undefined;
  const previous = answeredExchanges(
    estimate,
    turns.slice(0, index).filter((turn) => !(route && /^(address|unit)[01]$/.test(turn.id))),
  );
  const recent = route ? undefined : previous.pop();
  const work = id === 'itemWork' ? workPrompt(estimate, position.reviewingWork) : undefined;
  return {
    // Only the live prompt can name missing items. Recomputing past
    // examples after a list edit makes it look as if we asked a different question.
    work,
    current: work
      ? { ...turns[index], question: work.question }
      : id === 'largeItemStatus'
        ? { ...turns[index], question: largeItemQuestion(estimate) }
        : turns[index],
    route,
    recent,
    earlier: previous,
  };
}

export type QuestionView = NonNullable<ReturnType<typeof questionView>>;

// Only committed answers from the current route belong in its scrollback.
export function reviewThread(estimate: EstimateForm) {
  return answeredExchanges(estimate, estimateThread(estimate, estimate.size === truck));
}
