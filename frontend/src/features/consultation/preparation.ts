import type { EstimateForm } from '../../entities/estimate/model/form';
import { names } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { missingSpecification } from '../../entities/inventory/model/missing-specification';
import { preparationHelp, itemTip, workTip } from '../../entities/estimate/model/preparation-help';
import { stopPrompts } from '../../entities/address/model/stop-prompts';
import { followUpSummary } from './services/customer-questions';

// High-impact omissions come first. A date is useful only if the person
// has a date to give. Keep unresolved site and handling costs with staff.
function guidance(estimate: EstimateForm, target: string) {
  if (/^item\d+$/.test(target)) {
    const item = estimate.inventory?.[Number(target.slice(4))];
    if (item)
      return {
        rank: 1,
        short: item.sizeOnly ? item.name + ' 종류' : missingSpecification(item),
        hint: itemTip(item.name, Boolean(item.sizeOnly)).body,
      };
  }
  if (target === 'inventory' || target === 'largeItems')
    return {
      rank: 1,
      short: '큰 짐',
      hint: '방마다 가전과 가구를 살펴보세요. 에어컨과 건조기도 옮기면 함께 담아 주세요.',
    };
  if (target === 'editService')
    return {
      rank: 1,
      hint: '짐을 누가 포장하고 새집에서 정리할지 생각해 보세요.',
    };
  if (target === 'edit0')
    return {
      rank: 1,
      short: '집 크기',
      hint: '계약서나 부동산 매물의 면적을 확인해 보세요.',
    };
  const prompt = stopPrompts.review.fromAction(target);
  if (prompt) return {
    rank: prompt.field === 'helpers' ? 3 : 2,
    short: prompt.field === 'helpers' ? names[prompt.index] + ' 도움' : prompt.edit.label,
    hint: prompt.tip?.body ?? '',
  };
  const stop = names[Number(target.at(-1))];
  if (target.startsWith('transport'))
    return { rank: 1, short: stop + ' 운반', hint: preparationHelp.lift.body };
  if (target === 'revisedate' || target === 'storagePlan')
    return {
      rank: 3,
      hint: hasStorage(estimate)
        ? preparationHelp.storage.body
        : '계약서의 입주일과 지금 집을 비우는 날을 확인해 보세요.',
    };
  if (target.startsWith('loose')) return { rank: 3, short: '잔짐', hint: preparationHelp.boxes.body };
  if (target === 'editWork') {
    const tip = workTip(estimate.inventory);
    if (tip) return { rank: 3, short: tip.label, hint: tip.body };
  }
  if (target.startsWith('editFloor'))
    return { rank: 3, hint: '공동 현관부터 집까지 계단을 지나는지도 살펴보세요.' };
  if (target.startsWith('meeting'))
    return { rank: 4, hint: '차를 세우고 짐을 주고받을 위치를 확인해 보세요.' };
  if (target.startsWith('unit')) return { rank: 4, hint: '계약서나 우편물에서 동과 호수를 확인해 보세요.' };
  return { rank: 2, hint: '' };
}

export function preparationOverview(estimate: EstimateForm) {
  const { targets, consultation } = followUpSummary(estimate);
  const tasks = Array.from(targets as Map<string, string>, ([label, target]) => {
    const { rank, hint, short } = guidance(estimate, target);
    return { label, target, rank, hint, short: short ?? label };
  }).sort((left, right) => left.rank - right.rank);
  // Keep both edit targets. When two questions need the same check, only
  // the first unfinished one needs the instruction.
  const seen = new Set<string>();
  for (const task of tasks) {
    if (seen.has(task.hint)) task.hint = '';
    else seen.add(task.hint);
  }
  const preview = [...new Set(tasks.map((task) => task.short))].slice(0, 2);
  return {
    tasks,
    consultation: consultation as string[],
    count: tasks.length,
    preview: preview.join(' · '),
    first: preview[0],
  };
}

export type Preparation = ReturnType<typeof preparationOverview>;
