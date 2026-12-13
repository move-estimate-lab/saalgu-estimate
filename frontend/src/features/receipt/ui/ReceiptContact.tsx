import { fieldLabel } from '../../../shared/ui/field-style';
import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { Button } from '../../../shared/ui/Button';
import { TextInput } from '../../../shared/ui/TextInput';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { contactFeedback } from '../controller/contact-feedback';
import { useReceiptContactForm } from '../hooks/useReceiptContactForm';
import type { ReceiptOwner, SavedContact } from '../contracts/phone';
import { phoneLabel } from '../../../entities/contact/model/phone';

export function ReceiptContact({
  contact,
  owner,
  onSaved,
}: {
  contact: { phone: string };
  owner?: ReceiptOwner;
  onSaved: (contact: SavedContact) => void;
}) {
  const { form, savedNumber, correction, pending, submit } = useReceiptContactForm(
    contact,
    owner,
    onSaved,
    contactFeedback,
  );
  const number = (
    <b className="sg:font-label sg:tabular-nums" tabIndex={-1} data-saved-phone="" aria-live="polite">
      연락처 {phoneLabel(savedNumber)}
    </b>
  );
  return (
    <section className="receipt-contact sg:my-1 sg:break-keep">
      {owner ? (
        <details className="sg:m-0">
          <DisclosureSummary>
            {number}
            <span className="sg:ml-auto sg:text-[14px] sg:text-accent">번호 수정</span>
          </DisclosureSummary>
          <form ref={form} className="phone-correction" onInput={correction.clear} onSubmit={submit}>
            <label className={fieldLabel}>
              새 휴대폰 번호
              <TextInput
                type="tel"
                enterKeyHint="done"
                autoComplete="off"
                data-correction=""
                defaultValue={phoneLabel(savedNumber)}
                readOnly={pending}
              />
              <FeedbackSlot />
            </label>
            <small
              className={
                'correction-hint sg:my-2 sg:block sg:text-[14px] sg:leading-normal ' +
                (correction.status === 'error' ? 'save-error sg:text-error' : 'sg:text-muted')
              }
              role="status"
            >
              {correction.status === 'error'
                ? correction.message
                : '번호 변경 시 인증이 초기화돼요.'}
            </small>
            <Button
              variant="accent"
              type="submit"
              className="wide sg:mb-2 sg:w-full"
              data-act="correctPhone"
              aria-disabled={pending || undefined}
            >
              <span aria-live="polite">{pending ? '번호 저장 중…' : '번호 저장'}</span>
            </Button>
          </form>
        </details>
      ) : (
        number
      )}
    </section>
  );
}
