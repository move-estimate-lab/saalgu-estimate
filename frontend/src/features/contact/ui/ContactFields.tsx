import { fieldLabel } from '../../../shared/ui/field-style';
import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { CheckboxLabel } from '../../../shared/ui/CheckboxLabel';
import { Button } from '../../../shared/ui/Button';
import { TextInput } from '../../../shared/ui/TextInput';
import { useId } from 'react';
import { LoginAction } from '../../account/ui/LoginAction';
import { useAccountProfile } from '../../account/hooks/useAccountProfile';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { BoundEstimateField } from '../../estimate/model/form';
import { consentRows, verification } from './consent';
import { contactAuthNotice } from '../../../entities/contact/model/verification';
import { textValue } from '../../../shared/model/text';
import { requiredConsent } from '../services/required-consent';
import { phoneLabel, phoneOK } from '../../../entities/contact/model/phone';
function RequiredConsents({ data }: { data: EstimateForm }) {
  const detailsId = useId();
  const { checked } = requiredConsent.state(data.consents);
  return (
    <section className="required sg:mt-1">
      <div className="required-head sg:flex sg:items-center sg:justify-between sg:gap-2">
        <CheckboxLabel>
          <Checkbox data-required="" defaultChecked={checked} />
          필수 항목에 동의해요
        </CheckboxLabel>
        <Button
          variant="link"
          type="button"
          className="link sg:shrink-0"
          data-act="terms"
          aria-expanded="false"
          aria-controls={detailsId}
          data-expanded-label="접기"
          data-collapsed-label="개별 보기"
        >
          개별 보기
        </Button>
      </div>
      <FeedbackSlot className="sg:block sg:pl-8 sg:text-[13px] sg:leading-[1.55] sg:text-muted sg:has-[.field-issue]:[&>span]:hidden">
        <span>개인정보 수집·이용 및 협력업체 제공</span>
      </FeedbackSlot>
      <div
        className="individual sg:mt-2.5 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:pt-1"
        id={detailsId}
        data-disclosure-key="required-consents"
        hidden={true}
      >
        {consentRows(data, true)}
      </div>
    </section>
  );
}
function ContactPreferences({ data }: { data: EstimateForm }) {
  return (
    <>
      {verification(data)}
      <details className="optional sg:m-0 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:p-0">
        <DisclosureSummary>제휴·마케팅 동의 (선택)</DisclosureSummary>
        {consentRows(data, false)}
      </details>
    </>
  );
}
function ContactTimeField({ data, attr }: BoundEstimateField) {
  return (
    <label className={fieldLabel + ' contact-time sg:col-span-full sg:gap-1.5!'}>
      <span>
        통화 희망 시간{' '}
        <small className="sg:text-[13px] sg:text-muted sg:font-normal">(선택)</small>
      </span>
      <TextInput
        {...{
          [attr]: 'contactTime',
        }}
        maxLength={60}
        autoComplete="off"
        placeholder="예) 평일 저녁 6시 이후"
        defaultValue={textValue(data.contactTime)}
      />
    </label>
  );
}
// Reserve one validation line without adding another grid gap below the input.
const contactLabel = fieldLabel + ' sg:gap-0! sg:[&>span:first-child]:mb-1.5 sg:[&_[data-feedback-slot]]:mt-0!';
function ContactFields({ data }: { data: EstimateForm }) {
  const profile = useAccountProfile();
  return (
    <>
      <div className="contact-head sg:col-span-full sg:mb-1 sg:flex sg:min-h-touch sg:items-center sg:justify-between sg:gap-2">
        <h3 className="sg:m-0 sg:text-[17px] sg:font-label">연락처</h3>
        {!profile && <LoginAction variant="contact" label="로그인하고 불러오기" />}
      </div>
      <p className="sg:col-span-full sg:m-0 sg:text-note sg:text-muted">과제 체험용입니다. 실제 연락처 대신 예시 정보를 입력해 주세요.</p>
      <label className={contactLabel}>
        <span>이름</span>
        <TextInput
          aria-label="이름"
          data-person="name"
          enterKeyHint="next"
          autoComplete="name"
          placeholder="이름 입력"
          defaultValue={textValue(data.name)}
        />
        <FeedbackSlot className="sg:font-normal" />
      </label>
      <label className={contactLabel}>
        <span>휴대폰 번호</span>
        <TextInput
          aria-label="휴대폰 번호"
          type="tel"
          enterKeyHint="done"
          autoComplete="tel"
          data-person="phone"
          placeholder="010부터 입력"
          defaultValue={textValue(
            phoneOK({
              phone: data.phone,
            })
              ? phoneLabel(data.phone)
              : data.phone,
          )}
        />
        <FeedbackSlot className="sg:font-normal" />
      </label>
      <small className="auth-reset sg:col-span-full sg:empty:hidden" role="status">
        {contactAuthNotice(data)}
      </small>
    </>
  );
}
export { RequiredConsents, ContactPreferences, ContactTimeField, ContactFields };
