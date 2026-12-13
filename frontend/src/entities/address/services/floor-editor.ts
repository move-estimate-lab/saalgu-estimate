import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import { confirmFloorConditions, setManualFloor } from '@move-estimate-lab/quote-domain/estimate-record';
import { floorInput, hasFloor } from '../model/floor';

export const floorModes = [
  { kind: 'ground', label: '지상' },
  { kind: 'basement', label: '지하' },
  { kind: 'half', label: '반지하' },
] as const;

export type FloorMode = (typeof floorModes)[number]['kind'] | 'skip';
export type FloorCommand = { digits: string } | { mode: FloorMode };

export function updateStopFloor(estimate: EstimateForm, index: StopNumber, command: FloorCommand) {
  const entry = floorInput(estimate, index);
  if ('mode' in command && entry.kind === command.mode) return false;
  if ('digits' in command && (entry.disabled || !/^\d*(?:\.5?)?$/.test(command.digits))) return false;
  const mode = 'mode' in command ? command.mode : entry.kind;
  const digits = 'digits' in command ? command.digits : entry.disabled ? '' : entry.value;
  const value =
    mode === 'basement'
      ? ('지하 ' + digits).trim()
      : mode === 'half'
        ? '반지하'
        : mode === 'skip'
          ? ''
          : digits;
  setManualFloor(estimate, index, value, mode === 'skip');
  return true;
}

export function validateStopFloor(estimate: EstimateForm, index: StopNumber) {
  if (hasFloor(estimate, index)) return '';
  return estimate[`f${index}`] ? '1~999층' : '숫자 입력';
}

export function confirmStopFloor(estimate: EstimateForm, index: StopNumber) {
  const error = validateStopFloor(estimate, index);
  if (error) return error;
  // A partially typed floor (e.g. 1 on the way to 12) must not discard a saved carry answer.
  confirmFloorConditions(estimate, index);
  return '';
}
