import { fieldLabel } from '../../../shared/ui/field-style';
import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { TextInput } from '../../../shared/ui/TextInput';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { CheckboxLabel } from '../../../shared/ui/CheckboxLabel';
import { consentGroups } from '../../../entities/contact/model/consents';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { btn } from '../../shell/ui/base';

function consentRows(data, required) {
  return (required ? consentGroups.required : consentGroups.optional).map(([key, title, detail]) => (
    <div key={key} className="consent-row sg:relative sg:py-1">
      <CheckboxLabel className="sg:pr-16">
        <Checkbox data-consent={key} defaultChecked={data.consents?.[key] === true} />
        <span>{title}</span>
      </CheckboxLabel>
      {required ? <FeedbackSlot className="sg:empty:hidden" /> : ''}
      <details className="sg:m-0" data-disclosure-key={'consent-' + key}>
        <DisclosureSummary variant="inline" className="sg:absolute sg:right-0 sg:top-1">
          내용 보기
        </DisclosureSummary>
        <small className="sg:mb-2.5 sg:block sg:rounded-control sg:bg-paper sg:px-3.5 sg:py-3 sg:text-[14px] sg:leading-[1.6] sg:text-muted">
          {detail}
        </small>
      </details>
    </div>
  ));
}

function verification(data) {
  const method = data.verification || 'none';
  const title =
    method === 'none'
      ? '본인 인증 (선택)'
      : data.demoVerified
        ? '본인 인증 완료 · 변경'
        : '본인 인증';
  return (
    <LiveRegion>
      <details
        className="verify sg:m-0 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:p-0"
        open={method !== 'none' && !data.demoVerified}
      >
        <DisclosureSummary>{title}</DisclosureSummary>
        <div className="verify-options sg:grid sg:gap-2 sg:pb-3 sg:[@media(max-height:440px)]:gap-1 sg:[@media(max-height:440px)]:pb-1">
          {[
            ['none', '인증 없이 진행'],
            ['kakao', '카카오 인증'],
            ['sms', '문자 인증'],
          ].map(([key, label]) => (
            <OptionButton
              type="button"
              variant="row"
              key={key}
              data-method={key}
              aria-pressed={method === key}
            >
              {label}
            </OptionButton>
          ))}
        </div>
        {method === 'none' || data.demoVerified ? null : method === 'sms' ? (
          <>
            <label className={fieldLabel}>
              체험용 인증번호 · 1234
              <TextInput data-code="" inputMode="numeric" maxLength={4} autoComplete="off" />
              <FeedbackSlot />
            </label>
            {btn('verify', '인증하기', 'wide sg:my-2 sg:w-full', 'accent')}
          </>
        ) : (
          <>
            {btn('verify', '확인 완료', 'wide sg:my-2 sg:w-full', 'accent')}
            <FeedbackSlot />
          </>
        )}
      </details>
    </LiveRegion>
  );
}

export { consentRows, verification };
