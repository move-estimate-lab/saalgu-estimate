import type { EstimateForm } from '../../../entities/estimate/model/form';
import { planSummaryLabel } from '../../../entities/plan/model/display';
import { preparationOverview } from '../../consultation/preparation';
import { stage } from '../../navigation/model/stages';
import { resumeQuestion } from '../services/resume-question';

type RecentDraft = {
  data: EstimateForm;
  position: { step?: number; contacting?: unknown };
};

export function resumeCard({ data, position }: RecentDraft, savedCount: number) {
  const review = position.step === stage.review && !position.contacting &&
    resumeQuestion(data, position).step === stage.review;
  return {
    title: review ? '최근에 확인한 견적이에요' : '작성하던 견적이 있어요',
    summary: planSummaryLabel(data),
    action: review ? '견적 다시 보기' : '이어서 작성하기',
    preparation: review ? preparationOverview(data) : undefined,
    savedCount,
  };
}
