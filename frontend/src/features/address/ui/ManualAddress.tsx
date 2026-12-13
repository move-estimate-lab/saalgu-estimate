import { streetAddressIssue } from '../../../entities/address/model/address-answer';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { TextInput } from '../../../shared/ui/TextInput';
export function ManualAddressInput({
  initial, onCommit,
}: {
  initial: string;
  onCommit?: (value:string)=>void;
}) {
  return (
    <>
      <TextInput
        maxLength={estimateLimits.text}
        autoFocus={Boolean(onCommit)}
        id={onCommit ? undefined : 'manual'}
        onChange={onCommit && (event => {
          event.currentTarget.setCustomValidity(streetAddressIssue(event.currentTarget.value));
        })}
        onBlur={onCommit && (event => {
          const value = event.currentTarget.value.trim();
          if (value !== initial && value && event.currentTarget.validity.valid) onCommit(value);
        })}
        onKeyDown={onCommit && (event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (event.currentTarget.reportValidity()) event.currentTarget.blur();
          }
        })}
        aria-label="도로명주소 또는 동네"
        defaultValue={initial}
        enterKeyHint="done"
        placeholder="예) 서울 강남구 역삼동"
      />
      <FeedbackSlot />
    </>
  );
}
