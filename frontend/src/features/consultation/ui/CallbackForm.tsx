import { Button } from '../../../shared/ui/Button';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { ContactLayout } from '../../contact/ui/ContactLayout';
import {
  ContactFields,
  ContactTimeField,
  RequiredConsents,
  ContactPreferences,
} from '../../contact/ui/ContactFields';
import { photoChoice } from '../../inventory/ui/inventory';
import { preparationOverview } from '../preparation';
import { ContactReviewHeading } from './ContactReviewHeading';
import { requestsForm } from './AdditionalRequests';

function consultationConflicts(conflicts) {
  return conflicts.map(({ index, label, choices }) => (
    <section key={index} className="call-conflict sg:my-3 sg:grid sg:gap-2">
      <b>{label}에 어떤 내용을 쓸까요?</b>
      {choices.map((choice) => (
        <OptionButton
          type="button"
          variant="row"
          key={choice.key}
          data-act="resolveCall"
          data-index={index}
          data-use={choice.key}
        >
          {choice.label} · {choice.value}
        </OptionButton>
      ))}
    </section>
  ));
}

function callbackForm(session, conflicts, media) {
  const { data } = session;
  if (conflicts.length)
    return (
      <>
        {consultationConflicts(conflicts)}
      </>
    );
  return (
    <>
      <ContactLayout className="sg:-mt-2">
        <ContactFields data={data} />
        <ContactTimeField data={data} attr="data-call" />
      </ContactLayout>
      <Button
        type="button"
        variant="secondary"
        className="callback-review-link sg:mt-3 sg:mb-2 sg:flex sg:w-full sg:items-center sg:gap-2 sg:text-note! sg:[@media(max-height:540px)]:my-1! sg:[@media(max-height:540px)]:min-h-touch! sg:[@media(max-height:540px)]:py-1!"
        data-act="callReview"
      >
        <ContactReviewHeading preparation={data.size ? preparationOverview(data) : undefined} />
        <span aria-hidden="true">›</span>
      </Button>
      <RequiredConsents data={data} />
      {requestsForm(data, { compact: true })}
      {photoChoice(media)}
      <details className="call-options sg:mt-2 sg:border-t sg:border-divider sg:text-note">
        <DisclosureSummary variant="muted">본인 인증 · 마케팅 설정 (선택)</DisclosureSummary>
        <ContactPreferences data={data} />
      </details>
    </>
  );
}

export { callbackForm };
