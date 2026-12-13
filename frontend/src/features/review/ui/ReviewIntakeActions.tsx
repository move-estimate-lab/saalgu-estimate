import type { Preparation } from '../../consultation/preparation';
import { openReviewChecklist } from '../controller/checklist-position';
import { useBookingOffer } from '../../../entities/quote/hooks/useEstimatePreview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { DockAction } from '../../../shared/ui/DockAction';
import { Button } from '../../../shared/ui/Button';

export function ReviewIntakeActions({ estimate, preparation }: { estimate: EstimateForm; preparation: Preparation }) {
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
        <div className="sg:grid sg:grid-cols-1 sg:group-data-[checks-below]/dock:grid-cols-2 sg:gap-2">
          {preparation.next && (
            <Button
              variant="text"
              type="button"
              aria-controls="reviewQuestions"
              aria-label={'확인할 항목 ' + preparation.count + '개 보기 · ' + preparation.next.short}
              onClick={openReviewChecklist}
              className="sg:hidden sg:group-data-[checks-below]/dock:grid sg:content-center sg:text-start sg:gap-0.5 sg:px-0!"
              data-check-jump=""
            >
              <span className="sg:text-ink">
                {preparation.next.short}
                {preparation.count > 1 && <span className="sg:text-muted sg:font-normal"> 외 {preparation.count - 1}개</span>}
                <span className="sg:text-accent"> ›</span>
              </span>
              <span className="sg:font-normal sg:text-[13px]">{preparation.next.cue || '확인할 항목 ' + preparation.count + '개'}</span>
            </Button>
          )}
          <Button variant="primary" className="go sg:w-full" data-act="contactSection">
            <span className="contact-prefix sg:max-[360px]:hidden">이 조건으로 </span>상담받기
          </Button>
        </div>
      )}
    </DockAction>
  );
}
