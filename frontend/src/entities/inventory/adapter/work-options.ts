import { itemCatalog, itemWork } from '@move-estimate-lab/quote-domain';
import type { InventoryItem, InventoryTarget } from '../model/types';
import { itemLabel, inventoryBasis, itemWorkRequests } from '../model/summary';
import { type WorkChoice, workQuestionItems, workItems } from '../model/handling';

export function itemWorkNotes(item: InventoryItem) {
  const variant = itemCatalog.selected(item);
  if (!variant) return '';
  return [
    variant.requiresSeparateQuote && '별도 견적',
    variant.disallowGeneralMove && '일반이사 운반 제한',
    variant.requiresPacking && '포장 필요',
  ]
    .filter(Boolean)
    .join(' · ');
}

type Option = { key: string; label: string; choice: WorkChoice };
type Task = { id: WorkChoice['task']; title: string; options: Option[] };

export function itemWorkOptions(item: InventoryItem) {
  const { disassembly, install } = itemWork.capabilities(item);
  const end = itemWork.destinationWork(item);
  const tasks: Task[] = [];
  if (disassembly)
    tasks.push({
      id: 'disassembly',
      title: '출발지 분해',
      options: [
        { key: 'disassemble', label: '분해 요청', choice: { task: 'disassembly', answer: 'crew' } },
        { key: 'selfDisassembly', label: '직접 분해', choice: { task: 'disassembly', answer: 'self' } },
        { key: 'disassemblyNone', label: '필요 없음', choice: { task: 'disassembly', answer: 'none' } },
        { key: 'disassemblyUnsure', label: '미정', choice: { task: 'disassembly', answer: 'unsure' } },
      ],
    });
  if (install)
    tasks.push({
      id: 'installation',
      title: '도착지 ' + end,
      options: [
        { key: 'install', label: end + ' 요청', choice: { task: 'installation', answer: 'crew' } },
        { key: 'installationNone', label: '필요 없음', choice: { task: 'installation', answer: 'none' } },
        { key: 'installationUnsure', label: '미정', choice: { task: 'installation', answer: 'unsure' } },
      ],
    });
  const title = itemLabel(item);
  return { title, tasks, answers: itemWork.answers(item), selected: itemWorkRequests(item).join(' · ') };
}

export type WorkRow = {
  item: InventoryItem;
  title: string;
  label: string;
  options: Option[];
  answer?: WorkChoice['answer'];
};

export function workSelection(items: InventoryItem[]) {
  const eligible = workItems(items);
  const count = eligible.filter(itemWork.hasAnswer).length;
  const origin: WorkRow[] = [];
  const destination: WorkRow[] = [];
  for (const item of eligible) {
    const { title, tasks, answers } = itemWorkOptions(item);
    for (const task of tasks) {
      const rows = task.id === 'disassembly' ? origin : destination;
      rows.push({
        item,
        title,
        label: title + ' ' + task.title,
        options: task.options,
        answer: answers[task.id],
      });
    }
  }
  const active = itemWork.labels(eligible, 'available');
  const remaining = itemWork.labels(eligible, 'unconfirmed');
  return {
    origin,
    destination,
    destinationQuestion: '도착지에서 ' + active.destination + '할까요?',
    title: active.label,
    summary: remaining.label ? remaining.label + ' 미정' : count ? count + '개 품목 선택' : '선택하기',
  };
}

export function destinationWorkLink(items: InventoryItem[]) {
  const unanswered = items.filter((item) => !itemWork.answers(item).installation);
  const { destination } = itemWork.labels(unanswered, 'available');
  return destination ? '도착지 ' + destination + ' 보기' : undefined;
}

export function workPrompt(estimate: InventoryTarget, revisiting = false) {
  const { asking, items } = workQuestionItems(estimate, revisiting);
  const { label } = itemWork.labels(items, 'available');
  return {
    pending: asking,
    title: (label || '작업') + ' 선택',
    action: asking ? '작업할 짐 선택' : '작업 수정',
    examples: asking ? inventoryBasis({ inventory: items }, 2) : workReply(estimate),
    question: asking
      ? label + (label.endsWith('조립') ? '이' : '가') + ' 필요한 짐이 있나요?'
      : '선택한 작업은 이대로 할까요?',
  };
}

export function workReply(estimate: InventoryTarget) {
  const answered = workItems(estimate.inventory).filter(itemWork.hasAnswer);
  if (!answered.length) return;
  const labels = new Set(answered.map((item) => itemWorkRequests(item, 'customer').join(' · ')));
  if (labels.size === 1) return inventoryBasis({ inventory: answered }) + ' · ' + [...labels][0];

  const { origin, destination } = workSelection(answered);
  return [replyByStop('출발지', origin), replyByStop('도착지', destination)].filter(Boolean).join('\n');
}

function replyByStop(stop: string, rows: WorkRow[]) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const selected = row.options.find((option) => option.choice.answer === row.answer);
    if (!selected) continue;
    counts.set(selected.label, (counts.get(selected.label) || 0) + Number(row.item.count));
  }
  if (!counts.size) return;
  return stop + ' · ' + [...counts].map(([label, count]) => label + ' ' + count + '개').join(', ');
}
