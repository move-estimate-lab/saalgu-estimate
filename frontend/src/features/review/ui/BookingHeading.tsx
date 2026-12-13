import type { EstimateForm } from '../../../entities/estimate/model/form';
import { bookingMatches, type BookingRequest } from '../../../entities/estimate/model/review-contact';
import { useBookingOffer } from '../../../entities/quote/hooks/useEstimatePreview';

export function BookingHeading({ estimate, request }: { estimate: EstimateForm; request: BookingRequest }) {
  const { amount, loading } = useBookingOffer(estimate);
  const current = bookingMatches(request, amount);
  return (
    <header className="sg:grid sg:gap-1" aria-live="polite">
      <h2 className="contact-title sg:m-0 sg:text-[18px] sg:font-label">
        {current
          ? request.amount + '만 원으로 예약을 신청할까요?'
          : loading
            ? '예약 금액 확인 중'
            : '현재 견적을 다시 확인해 주세요'}
      </h2>
      {current && <span className="sg:text-note sg:text-muted">예약금과 배차는 별도로 확인해요.</span>}
    </header>
  );
}
