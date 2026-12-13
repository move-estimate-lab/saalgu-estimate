import type { EstimateForm } from '../../../entities/estimate/model/form';
import { tripEntry, type TripTextField } from '../../../entities/schedule/model/requested-time';
import { TextReply } from '../../../shared/ui/TextReply';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';

export function TripTextReply({
  estimate,
  field,
  draft,
  onDraft,
  editing = false,
}: {
  estimate: EstimateForm;
  field: TripTextField;
  draft?: string;
  onDraft?: (text: string) => void;
  editing?: boolean;
}) {
  const entry = tripEntry(estimate, field);
  return (
    <div data-trip-reply={field} className="sg:grid sg:gap-3">
      <TextReply
        id={editing ? 'editTripText' : field}
        allowEmpty={editing}
        label={entry.label}
        initialValue={draft ?? estimate[field] ?? ''}
        placeholder={entry.example}
        command="sendTripText"
        onDraft={onDraft}
        maxLength={entry.maxLength}
        submitLabel={editing ? '저장' : undefined}
      >
        {!editing && <ReplyChoice data-act="skipTripText">아직 미정이에요</ReplyChoice>}
      </TextReply>
    </div>
  );
}
