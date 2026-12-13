import type { EstimateForm } from '../entities/estimate/model/form';
import type { AnswerDraft } from '../features/conversation/model/answer-draft';
import { AnswerEditor } from '../features/conversation/ui/AnswerEditor';
import { AnswerPrice } from '../features/conversation/ui/AnswerPrice';
import { Button } from '../shared/ui/Button';

type PanelContext = {
  draft: AnswerDraft;
  fromReview: boolean;
  onApply(estimate: EstimateForm): void;
};

export function answerPanel(context: PanelContext) {
  const { draft } = context;
  const { sheet } = draft;
  const showPrice = sheet.kind === 'scope' || sheet.kind === 'schedule' || sheet.kind === 'floor';
  const formId = 'chat-answer-editor';
  return {
    body: <AnswerEditor {...context} formId={formId} />,
    footer: sheet.saveLabel && (
      <div
        className={
          showPrice
            ? 'sg:grid sg:grid-cols-[minmax(max-content,1fr)_minmax(0,1fr)] sg:items-center sg:gap-3'
            : undefined
        }
      >
        {showPrice && <AnswerPrice draft={draft} />}
        <Button
          type="submit"
          form={formId}
          variant="primary"
          className="go sg:w-full sg:whitespace-nowrap sg:max-[359px]:px-2! sg:max-[359px]:text-base!"
        >
          {sheet.saveLabel}
        </Button>
      </div>
    ),
  };
}
