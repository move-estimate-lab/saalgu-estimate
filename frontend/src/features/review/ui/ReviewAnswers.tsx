import { reviewSubmitLabel, type ReviewContact } from '../../../entities/estimate/model/review-contact';
import { BookingHeading } from './BookingHeading';
import type { ReactNode } from 'react';
import { deferredScope, hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { PhotoSession } from '../../inventory/photo-session';
import type { RouteMaps } from '../../address/contracts/maps';
import { ReviewIntakeActions } from './ReviewIntakeActions';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { ContactLayout } from '../../contact/ui/ContactLayout';
import { EstimateCard } from './EstimateCard';
import { stage } from '../../navigation/model/stages';
import { firstIncompleteQuestion } from '../../navigation/services/question-completion';
import { missingAnswers } from '../services/review';
import { btn } from '../../shell/ui/base';
import { go } from '../../navigation/ui/QuestionControls';
import { needsPickupTime } from '../../../entities/schedule/model/dates';
import {
  ContactFields,
  RequiredConsents,
  ContactTimeField,
  ContactPreferences,
} from '../../contact/ui/ContactFields';
import { PickupTimeField } from '../../plan/ui/ScheduleFields';
import { ContactReviewHeading } from '../../consultation/ui/ContactReviewHeading';
import { preparationOverview } from '../../consultation/preparation';
import { requestsForm } from '../../consultation/ui/AdditionalRequests';
import { photoChoice } from '../../inventory/ui/inventory';

function remainingReview(data, missing) {
  const { steps, action } = missingAnswers(data, missing);
  return {
    notice: (
      <p id="remainingReviewNotice" role="status" className="sg:my-2 sg:text-note sg:font-action sg:text-muted">
        {steps.join(' · ')} 확인 필요
      </p>
    ),
    action,
  };
}

type ReviewPage = {
  contacting: ReviewContact;
  canReuseContact: boolean;
  fromCallback: boolean;
  media: PhotoSession;
  routeMaps: RouteMaps;
};

export function ReviewAnswers({ estimate: d, page, children }: {
  estimate: EstimateForm;
  page: ReviewPage;
  children?: ReactNode;
}) {
  const { contacting, canReuseContact, media, routeMaps, fromCallback } = page;
  const booking = contacting && contacting.kind === 'booking' ? contacting : undefined;
  const storing = hasStorage(d);
  // When three price options take up the first screen, keep the cargo
  // shortcut next to their common basis even on a short phone.
  const comparingRates = deferredScope(d) && !d.cargo && (d.inventory?.length ?? 0) <= 1;
  const preparation = preparationOverview(d);
  const missing = firstIncompleteQuestion(d);
  const remaining = missing !== stage.review ? remainingReview(d, missing) : null;
  const document = (
      <EstimateCard estimate={{ data: d }}>
        <EstimateCard.Cost />
        {!fromCallback && remaining?.notice}
        <EstimateCard.Answers title={null}>
          <EstimateCard.AnswerHeading title={contacting || fromCallback ? '신청 내용' : '이사 조건'}>
            {!contacting && !fromCallback && d.size && children}
          </EstimateCard.AnswerHeading>
          {!comparingRates && <EstimateCard.Questions preparation={preparation} />}
          <EstimateCard.Inventory />
          {comparingRates && <EstimateCard.Questions preparation={preparation} />}
          <div data-return-group="">
            <EstimateCard.Date />
            {storing && <EstimateCard.Storage />}
          </div>
          <EstimateCard.Route>
            <EstimateCard.Map maps={routeMaps} />
          </EstimateCard.Route>
          {fromCallback && <EstimateCard.Size />}
          <EstimateCard.Plan />
          {!storing && <div data-return-group=""><EstimateCard.Storage /></div>}
          <EstimateCard.DocumentFacts />
        </EstimateCard.Answers>
      </EstimateCard>
  );
  if (contacting && !fromCallback && !remaining) {
    return (
        <ContactLayout variant="sheet">
          {booking && <BookingHeading estimate={d} request={booking} />}
          <ContactLayout>
            {canReuseContact
              ? btn('reuseContact', '전화 상담에 적은 연락 정보 불러오기', 'reuse-contact', 'assist')
              : ''}
            <ContactFields data={d} />
            {!storing && needsPickupTime(d) ? <PickupTimeField data={d} attr="data-field" /> : ''}
          </ContactLayout>
          {!booking && <ContactLayout className="optional-contact">
            <ContactTimeField data={d} attr="data-field" />
          </ContactLayout>}
          <details className="contact-conditions">
            <DisclosureSummary className="sg:min-w-0 sg:border-y sg:border-divider sg:text-note sg:[@media(max-height:540px)]:py-0!">
              <ContactReviewHeading preparation={booking ? undefined : preparation} />
            </DisclosureSummary>
            {document}
          </details>
          <RequiredConsents data={d} />
          {!booking && <div className="review-tools">{requestsForm(d, { compact: true })}</div>}
          {photoChoice(media)}
          {go(reviewSubmitLabel(contacting))}
          <details className="review-options">
            <DisclosureSummary variant="muted">본인 인증 · 마케팅 설정 (선택)</DisclosureSummary>
            <ContactPreferences data={d} />
          </details>
        </ContactLayout>
    );
  }
  return (
    <>
      {document}
      {fromCallback ? go('전화 요청 계속', 'returnToCall') : remaining
        ? go(remaining.action) : <ReviewIntakeActions estimate={d} preparation={preparation} />}
    </>
  );
}
