import { inventoryTurns } from '../../../entities/inventory/model/turns';
import { names, itemWork } from '@move-estimate-lab/quote-domain';
import { stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { stopPrompts } from '../../../entities/address/model/stop-prompts';
import { canCheckLift, liftRestrictionLabel } from '../../../entities/address/model/lift-access';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { estimateChecks, groupChecks, type EstimateCheck } from '../../../entities/estimate/services/follow-up';
import { editCommand, stageForStop } from '../../navigation/model/stages';

// Address, carry and equipment decisions do not all belong to the same person.
// Use the semantic subject to choose an editor. Copy is only for display.
export function followUpSummary(data: EstimateForm) {
  const checks = estimateChecks(data, { requestsShown: true });
  const remaining = new Set(checks);
  const targets = new Map<string, string>();
  const actions: { row: EstimateCheck; label: string; target: string }[] = [];
  function targetFor(row: EstimateCheck, target: string, label: string) {
    if (targets.has(label)) return;
    targets.set(label, target);
    actions.push({ row, target, label });
  }
  function prepare(row: EstimateCheck, target: string, label = row.label) {
    remaining.delete(row);
    targetFor(row, target, label);
  }
  for (const code of ['date', 'deliveryDate', 'size', 'scope', 'kitchen'] as const) {
    const row = checks.find((check) => check.code === code);
    if (!row) continue;
    const commands = {
      date: 'revisedate',
      deliveryDate: 'storagePlan',
      size: 'edit0',
      scope: 'editService',
      kitchen: 'editService',
    };
    prepare(row, commands[code]);
  }
  for (const stop of stopNumbers) {
    const address = editCommand(stageForStop(stop));
    const place = names[stop];
    for (const row of checks.filter((check) => check.stop === stop)) {
      switch (row.code) {
        case 'address':
          prepare(row, address, place + ' 주소');
          break;
        case 'street':
          prepare(row, address, place + ' 도로명·번지');
          break;
        case 'block':
          prepare(row, 'unit' + stop);
          break;
        case 'floor':
          prepare(row, 'editFloor' + stop);
          break;
        case 'transport':
          if (row.status === '미입력') prepare(row, 'transport' + stop);
          else if (canCheckLift(data, stop)) targetFor(row, 'transport' + stop, place + ' 건물 운반 규정');
          break;
        case 'handoff':
          prepare(row, 'meeting' + stop, place + '에서 차량을 만날 곳');
          break;
        default: {
          const target = stopPrompts.review.checkTarget(stop, row.code);
          if (target) prepare(row, target.action, target.label);
        }
      }
    }
  }
  for (const row of checks) {
    switch (row.code) {
      case 'inventory':
        prepare(row, 'inventory', '옮길 큰 짐의 종류와 수량');
        break;
      case 'largeItems':
        prepare(row, 'largeItems', '큰 짐 유무');
        break;
      case 'looseItems':
        prepare(row, 'looseItems', '박스에 담을 잔짐이 있는지');
        break;
      case 'boxCount':
      case 'packedCount':
      case 'plannedCount':
        prepare(row, 'looseBoxes');
        break;
      case 'spec':
        prepare(row, 'item' + row.itemIndex);
        break;
    }
  }
  const work = checks.filter(({ code }) => code === 'work');
  if (work.length) {
    const title =
      work.length === 1 ? work[0].label : itemWork.labels(data.inventory, 'unconfirmed').label + ' 필요 여부';
    for (const row of work) prepare(row, inventoryTurns.editWork.command, title);
  }
  const manual = checks.filter(({ code }) => code === 'manualAddress');
  if (manual.length === 2) manual.forEach((row) => remaining.delete(row));
  const outstanding = [...remaining];
  const consultation = Object.values(groupChecks(outstanding)).flat();
  if (manual.length === 2) consultation.push('직접 적은 출발지와 도착지 확인');
  // A customer can verify a lift restriction without selecting equipment.
  // Keep that decision with staff and distinguish it from a missing fact.
  const transport = stopNumbers.filter((stop) =>
    outstanding.some((row) => row.code === 'transport' && row.stop === stop),
  );
  const restricted = transport.filter((stop) => liftRestrictionLabel(data, stop));
  const pending = restricted.length ? restricted : transport;
  const decision = pending.length === 2 ? '양쪽' : pending.length ? names[pending[0]] : '';
  return {
    preparation: [...targets.keys()],
    targets,
    actions,
    consultation,
    handoff: {
      subject: outstanding[0]?.code ?? manual[0]?.code,
      method: decision && decision + ' 운반 방법',
      restriction: restricted.length ? decision + ' 운반' : '',
    },
  };
}
