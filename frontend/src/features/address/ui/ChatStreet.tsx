import { names } from '@move-estimate-lab/quote-domain';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { ReplyComposer } from '../../../shared/ui/ReplyComposer';
import { useStreetReply, type StreetReply } from '../hooks/useStreetReply';
import { AddressSearchTrigger, DeferStreet, StreetActions } from './AddressEntryActions';

type Props = {
  address: StreetReply;
  onDraft(value: string): void;
};

export function ChatStreet({ address, onDraft }: Props) {
  const field = useStreetReply(address, onDraft);
  return (
    <div
      className="address-entry sg:grid sg:min-w-0 sg:gap-2.5"
      role="group"
      aria-label={names[address.index] + ' 주소 입력 방법'}
    >
      <ReplyComposer>
        <ReplyComposer.WrappedInput
          id="chatStreet"
          aria-label="주소"
          placeholder="동네나 주소를 직접 입력"
          value={field.value}
          maxLength={estimateLimits.text}
          onValueChange={field.update}
        />
        {!field.empty && <ReplyComposer.Clear label="주소" onClear={() => field.update('')} />}
        <ReplyComposer.Send command="sendChatStreet" label="주소" disabled={field.empty} />
      </ReplyComposer>
      <StreetActions>
        <AddressSearchTrigger variant="action" />
        {field.canDefer && <DeferStreet index={address.index} />}
      </StreetActions>
    </div>
  );
}
