import { useBookingOffer } from '../../../entities/quote/hooks/useEstimatePreview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { DockAction } from '../../../shared/ui/DockAction';
import { Button } from '../../../shared/ui/Button';

export function ReviewIntakeActions({ estimate }: { estimate: EstimateForm }) {
  const { amount } = useBookingOffer(estimate);
  return (
    <DockAction command="contactSection">
      {amount ? (
        <div className="sg:grid sg:grid-cols-2 sg:items-center sg:gap-1.5 sg:[&_button]:px-1 sg:[&_button]:whitespace-nowrap">
          <Button variant="secondary" data-act="contactSection">
            상담받기
          </Button>
          <Button variant="primary" data-act="bookQuote" data-value={amount}>
            예약하기
          </Button>
        </div>
      ) : (
        <Button variant="primary" className="go sg:w-full" data-act="contactSection">
          <span className="contact-prefix sg:max-[360px]:hidden">이 조건으로 </span>상담받기
        </Button>
      )}
    </DockAction>
  );
}
