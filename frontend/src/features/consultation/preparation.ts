import { names, truck } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../entities/estimate/model/form';
import type { EstimateCheck } from '../../entities/estimate/services/follow-up';
import { missingSpecification } from '../../entities/inventory/model/missing-specification';
import { preparationHelp, itemTip, workTip } from '../../entities/estimate/model/preparation-help';
import { stopPrompts } from '../../entities/address/model/stop-prompts';
import { consultationPreview } from './services/contact-summary';
import { followUpSummary } from './services/customer-questions';

type Guidance = { rank: number; short?: string; topic?: string; discussion?: string; cue?: string; hint?: string };

// One short cue for the next useful action, with more detail available on demand.
// Use the missing fact, not the edit command: one panel can answer several questions.
function guidance(estimate: EstimateForm, row: EstimateCheck, target: string): Guidance {
  switch (row.code) {
    case 'size':
      return { rank: 1, short: '집 크기', cue: preparationHelp.size.cue, hint: preparationHelp.size.body };
    case 'scope':
      return estimate.size === truck
        ? { rank: 1, short: '용달 운반 범위', cue: '직접 옮길 구간 확인', hint: '차량까지만 옮길지, 집 안까지 도움이 필요한지 확인해 보세요.' }
        : { rank: 1, topic: '방식', cue: '포장과 정리 범위 선택', hint: '짐을 누가 포장하고 새집에서 정리할지 생각해 보세요.' };
    case 'kitchen':
      return { rank: 1, cue: '따로 맡길지 선택', hint: '주방 짐과 옷을 직접 포장할지 정해 주세요.' };
    case 'spec': {
      const item = estimate.inventory?.[row.itemIndex];
      if (!item) break;
      const tip = itemTip(item.name, Boolean(item.sizeOnly));
      return {
        rank: 1,
        short: item.sizeOnly ? item.name + ' 종류' : missingSpecification(item),
        topic: item.name,
        discussion: item.name + (item.sizeOnly ? ' 종류' : item.description ? ' 규격' : ' 정보'),
        cue: tip.cue,
        hint: tip.body,
      };
    }
    case 'inventory':
    case 'largeItems':
      return estimate.size === truck
        ? { rank: 1, short: '옮길 짐', topic: '짐', cue: '품목과 수량 확인', hint: '옮길 짐의 종류와 개수를 확인해 보세요.' }
        : { rank: 1, short: '큰 짐', topic: '짐', cue: '방마다 가전·가구 확인', hint: '방마다 옮길 가전과 가구를 살펴보세요.' };
    case 'transport':
      return {
        rank: 1,
        short: names[row.stop] + ' 운반',
        topic: names[row.stop] + ' 운반',
        cue: row.status === '미입력' ? '운반 방법 선택' : preparationHelp.lift.cue,
        hint: row.status === '미입력' ? '' : preparationHelp.lift.body,
      };
    case 'address':
    case 'street':
      return {
        rank: 2, topic: '주소', cue: '도로명이나 건물명 검색',
        discussion: names[row.stop] + (row.code === 'address' ? ' 주소' : ' 상세 주소'),
      };
    case 'date':
    case 'deliveryDate':
      return hasStorage(estimate)
        ? { rank: 3, cue: preparationHelp.storage.cue, hint: preparationHelp.storage.body }
        : { rank: 3, topic: '날짜', cue: '계약서 입주일 확인', hint: '계약서의 입주일과 지금 집을 비우는 날을 확인해 보세요.' };
    case 'looseItems':
    case 'boxCount':
    case 'plannedCount':
    case 'packedCount':
      return { rank: 3, short: '잔짐', cue: preparationHelp.boxes.cue, hint: preparationHelp.boxes.body };
    case 'work': {
      const tip = workTip(estimate.inventory);
      if (tip) return { rank: 3, short: tip.label, cue: tip.title, hint: tip.body };
      break;
    }
    case 'floor':
      return { rank: 3, cue: '현관부터 계단 확인', hint: '공동 현관부터 집까지 계단을 지나는지도 살펴보세요.' };
    case 'handoff':
      return { rank: 4, short: names[row.stop] + ' 인계 위치', cue: '정차할 곳 확인', hint: '차를 세우고 짐을 주고받을 위치를 확인해 보세요.' };
    case 'block':
      return { rank: 4, cue: '우편물에서 동·호수 확인', hint: '계약서나 우편물에서 동과 호수를 확인해 보세요.' };
  }
  const prompt = stopPrompts.review.fromAction(target);
  if (prompt) return {
    rank: prompt.field === 'helpers' ? 3 : 2,
    short: prompt.field === 'helpers' ? names[prompt.index] + ' 도움' : prompt.edit.label,
    cue: prompt.tip?.cue,
    hint: prompt.tip?.body,
  };
  return { rank: 2 };
}

export function preparationOverview(estimate: EstimateForm) {
  const { actions, consultation, handoff } = followUpSummary(estimate);
  const tasks = actions.map(({ label, target, row }) => {
    const { rank, hint = '', cue, short = label, topic = short, discussion = short } = guidance(estimate, row, target);
    return { label, target, rank, hint, short, topic, discussion, cue, subject: row.code };
  }).sort((left, right) => left.rank - right.rank);
  const seen = new Set<string>();
  for (const task of tasks) {
    if (seen.has(task.hint)) task.hint = '';
    else seen.add(task.hint);
  }
  const topics = [...new Set(tasks.map((task) => task.topic))];
  const next = tasks[0];
  const remaining = topics.slice(1);
  const compact = remaining.slice(0, 4).join('·');
  const more = compact.length > 12 || remaining.length > 4;
  const other = more ? remaining.slice(0, 2).join('·') + ' 등' : compact;
  return {
    tasks,
    consultation: consultation as string[],
    count: tasks.length,
    next,
    remaining: other,
    ...consultationPreview({ tasks, handoff }),
  };
}

export type Preparation = ReturnType<typeof preparationOverview>;
