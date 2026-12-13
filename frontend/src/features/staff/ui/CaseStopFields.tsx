import { CarryDetailsFields } from '../../address/ui/CarryDetailsFields';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { useStopAnswers } from '../../address/hooks/useStopAnswers';
import { TransportChoices } from '../../address/ui/AddressFields';
import { FloorEditor } from '../../address/ui/FloorEditor';

type Props = { estimate: EstimateForm; index: StopNumber; onChange: () => void; };

export function CaseFloorField({ estimate, index, onChange, onConfirm }: Props & { onConfirm(): void }) {
  return <FloorEditor labelMode="panel" estimate={estimate} index={index} onChange={onChange} onConfirm={onConfirm} />;
}

export function CaseCarryFields({ estimate, index, onChange }: Props) {
  const {selectMethod} = useStopAnswers(estimate, index, onChange);
  return (
    <>
      <TransportChoices
        audience="staff"
        data={estimate}
        index={index}
        onSelect={selectMethod}
      />
      <CarryDetailsFields estimate={estimate} index={index} onChange={onChange} />
    </>
  );
}
