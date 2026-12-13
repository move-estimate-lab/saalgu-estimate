import { stopNoteExample } from '../../../entities/address/model/transport-options';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { TextReply } from '../../../shared/ui/TextReply';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import type { StopNumber } from '../../../entities/estimate/model/form';

export function StopNoteReply({
  index,
  initialValue,
  onDraft,
}: {
  index: StopNumber;
  initialValue: string;
  onDraft?: (value: string) => void;
}) {
  return (
    <TextReply
      id="chatStopNote"
      multiline
      label="운반 메모"
      initialValue={initialValue}
      maxLength={estimateLimits.text}
      placeholder={stopNoteExample(index)}
      command="sendStopNote"
      onDraft={onDraft}
    >
      <ReplyChoice data-act="skipStopNote">전할 말 없어요</ReplyChoice>
    </TextReply>
  );
}
