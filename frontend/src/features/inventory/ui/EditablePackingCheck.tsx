import type { EstimateForm } from '../../../entities/estimate/model/form';
import { usePackingAnswers } from '../hooks/usePackingAnswers';
import { PackingCheck } from './PackingCheck';

export function EditablePackingCheck({
  estimate,
  onChange,
  section,
}: {
  estimate: EstimateForm;
  onChange: () => void;
  section?: 'large' | 'loose';
}) {
  const { select, setBoxCount, setBreakdown } = usePackingAnswers(estimate, onChange);
  if (section === 'large') return <PackingCheck.LargeItems estimate={estimate} onSelect={select} />;
  if (section === 'loose')
    return (
      <PackingCheck.LooseItems layout="form" estimate={estimate} onSelect={select} onBoxCount={setBoxCount} onBreakdown={setBreakdown} />
    );
  return <PackingCheck estimate={estimate} onSelect={select} onBoxCount={setBoxCount} onBreakdown={setBreakdown} />;
}
