import {
  useId,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { flushSync } from 'react-dom';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { floorInput } from '../../../entities/address/model/floor';
import {
  updateStopFloor,
  validateStopFloor,
  type FloorMode,
  type FloorCommand,
} from '../../../entities/address/services/floor-editor';

export interface FloorEditorProps {
  estimate: EstimateForm;
  index: StopNumber;
  customer?: boolean;
  onChange(): void;
  onConfirm(): void;
}

export function useFloorEditor({ estimate, index, customer, onChange, onConfirm }: FloorEditorProps) {
  const fieldId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [, refresh] = useReducer((v: number) => v + 1, 0);
  const [error, setError] = useState('');
  const entry = floorInput(estimate, index);
  const validate = () => validateStopFloor(estimate, index);

  function apply(command: FloorCommand) {
    if (!updateStopFloor(estimate, index, command)) return;
    // A numeric mode can re-enable the input. Commit before focusing it.
    flushSync(() => {
      setError((previous) => (previous ? validate() : ''));
      refresh();
    });
    onChange();
  }
  function select(mode: FloorMode) {
    apply({ mode });
    if (customer && mode === 'skip') return onConfirm();
    const field = input.current;
    if (!field || field.disabled) return;
    field.focus({ preventScroll: true });
    field.select();
  }
  function bindInput(element: HTMLInputElement | null) {
    input.current = element;
    element?.setCustomValidity(validate());
  }
  function type(event: ChangeEvent<HTMLInputElement>) {
    // This field writes its own draft. The delegated generic-form listener handles other answers.
    event.stopPropagation();
    apply({ digits: event.currentTarget.value });
  }
  function blur(event: FocusEvent<HTMLInputElement>) {
    if (event.currentTarget.value && !event.relatedTarget?.closest('.floor-alternatives'))
      setError(validate());
  }
  function invalid(event: FormEvent<HTMLInputElement>) {
    event.preventDefault();
    setError(validate());
    event.currentTarget.focus();
  }
  function enter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat && event.currentTarget.reportValidity()) onConfirm();
  }
  return {
    field: {
      entry,
      error,
      id: customer ? 'floorValue' : fieldId,
      errorId: fieldId + '-error',
      bind: bindInput,
      toggleLanding() {
        if (entry.step.value) apply({ digits: entry.step.value });
      },
      type,
      blur,
      invalid,
      enter,
    },
    select,
  };
}
