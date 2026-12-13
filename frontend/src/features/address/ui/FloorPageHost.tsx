import { createContext, useContext } from 'react';
import { FloorEditor } from './FloorEditor';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';

export interface FloorPageHost {
  onChange(): void;
  onConfirm(index: StopNumber): void;
}
export const FloorPageContext = createContext<FloorPageHost | null>(null);

export function CustomerFloorEditor({
  estimate,
  index,
  labelMode,
}: {
  estimate: EstimateForm;
  index: StopNumber;
  labelMode?: 'question' | 'field';
}) {
  const host = useContext(FloorPageContext);
  if (!host) throw Error('Missing estimate floor controller');
  return (
    <FloorEditor
      customer
      labelMode={labelMode}
      estimate={estimate}
      index={index}
      onChange={host.onChange}
      onConfirm={() => host.onConfirm(index)}
    />
  );
}
