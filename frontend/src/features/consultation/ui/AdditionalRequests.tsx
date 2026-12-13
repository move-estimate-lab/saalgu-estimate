import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { NoteField } from '../../../shared/ui/NoteField';
import { requestOptions } from '../../../entities/estimate/model/requests';
import { textValue } from '../../../shared/model/text';

interface RequestDraft {
  requests?: string[];
  requestNote?: string;
}

interface RequestFieldsProps {
  request: RequestDraft;
  onToggle?: (tag: string) => void;
  onNoteChange?: (value: string) => void;
}

export function RequestFields({ request, onToggle, onNoteChange }: RequestFieldsProps) {
  return (
    <div className="sg:grid sg:gap-3 sg:[@media(max-height:540px)]:gap-2">
      <div
        className="tags sg:flex sg:flex-wrap sg:gap-1.5"
        role="group"
        aria-label="추가 요청"
      >
        {requestOptions.map((item) => (
          <OptionButton
            type="button"
            variant="chip"
            key={item}
            className="sg:grow sg:basis-[max-content] sg:break-keep sg:px-3!"
            data-request={onToggle ? undefined : item}
            aria-pressed={request.requests?.includes(item) ?? false}
            onClick={onToggle && (() => onToggle(item))}
          >
            {item}
          </OptionButton>
        ))}
      </div>
      <NoteField
        label="요청 메모"
        maxLength={estimateLimits.text}
        data-field={onNoteChange ? undefined : 'requestNote'}
        defaultValue={textValue(request.requestNote)}
        onChange={onNoteChange && ((event) => onNoteChange(event.currentTarget.value))}
      />
    </div>
  );
}

export function requestsForm(data: RequestDraft, { compact = false } = {}) {
  const answered = Boolean(data.requests?.length || data.requestNote);
  return (
    <details className="requests sg:my-1" open={!compact && answered}>
      <DisclosureSummary>
        {answered ? '추가 요청 보기·수정' : '예산·추가 요청 남기기'}
      </DisclosureSummary>
      <RequestFields request={data} />
    </details>
  );
}
