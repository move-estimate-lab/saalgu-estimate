import type { EstimateForm } from '../../../entities/estimate/model/form';
import { AddressEditForm } from '../../address/ui/AddressEditForm';
import { CargoNoteField } from '../../../entities/inventory/ui/CargoNoteField';
import { FloorEditor } from '../../address/ui/FloorEditor';
import { TransportChoices } from '../../address/ui/AddressFields';
import { StopChoiceOptions } from '../../address/ui/StopChoiceOptions';
import { CarryDetailsFields } from '../../address/ui/CarryDetailsFields';
import { ServiceOptions } from '../../plan/ui/ServiceOptions';
import { PlanSelectionContext } from '../../plan/hooks/usePlanChoice';
import { ScheduleEditor } from '../../plan/ui/ScheduleEditor';
import { useAnswerDraft } from '../hooks/useAnswerDraft';
import type { AnswerDraft } from '../model/answer-draft';

type Props = {
  draft: AnswerDraft;
  formId: string;
  fromReview: boolean;
  onApply(estimate: EstimateForm): void;
};

export function AnswerEditor({ draft, formId, fromReview, onApply }: Props) {
  const { data, sheet } = draft;
  const { error, actions, field } = useAnswerDraft(draft, onApply);
  if (sheet.kind === 'street' || sheet.kind === 'route') {
    return (
      <AddressEditForm
        formId={formId}
        estimate={data}
        index={sheet.index}
        includeUnit={sheet.kind === 'route'}
        onApply={onApply}
      />
    );
  }
  return (
    <form
      className="sg:m-0 sg:grid sg:min-w-0 sg:gap-4 sg:[@media(max-height:620px)]:gap-2"
      id={formId}
      onSubmit={actions.submit}
    >
      <PlanSelectionContext.Provider value={actions.choose}>
        {sheet.kind === 'scope' && (
          <ServiceOptions estimate={data} surface={fromReview ? 'review' : 'sheet'} editing />
        )}
        {sheet.kind === 'schedule' && (
          <ScheduleEditor estimate={data} surface={fromReview ? 'review' : 'answer'} onChange={actions.refresh} />
        )}
      </PlanSelectionContext.Provider>
      {sheet.kind === 'cargoNote' && (
        <CargoNoteField surface="panel" inventory={data} onChange={actions.editCargoNote} />
      )}
      {sheet.kind === 'floor' && (
        <FloorEditor
          labelMode="panel"
          estimate={data}
          index={sheet.index}
          onChange={actions.refresh}
          onConfirm={actions.confirm}
        />
      )}
      {sheet.kind === 'transport' && (
        <TransportChoices data={data} index={sheet.index} onSelect={actions.transport} />
      )}
      {field && <StopChoiceOptions choice={field.choice} onSelect={field.select} />}
      {(sheet.kind === 'assistance' || sheet.kind === 'note') && (
        <CarryDetailsFields variant={sheet.kind} estimate={data} index={sheet.index} onChange={actions.refresh} />
      )}
      {error && (
        <p className="sg:m-0 sg:text-error sg:text-note" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
