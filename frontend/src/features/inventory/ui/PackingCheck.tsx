import { InlineLooseBreakdown } from './LooseBreakdown';
import { Button } from '../../../shared/ui/Button';
import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { useId, useState } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import {
  isHouseholdPacking,
  largeItemAnswers,
  looseItemAnswers,
  packingAnswerLabel,
  packingAnswers,
  boxCountValue,
  type PackingAnswerField,
} from '../../../entities/inventory/model/packing-check';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { ChoiceInput } from '../../../shared/ui/ChoiceInput';
import { BoxCountField } from './BoxCountField';

type AnswerListener = (field: PackingAnswerField, answer: string) => void;

interface PackingCheckProps {
  estimate: EstimateForm;
  onBoxCount: (count?: number) => void;
  onBreakdown: (detail: LooseBreakdown) => void;
  onSelect: AnswerListener;
}

function Answers({
  field,
  estimate,
  onSelect,
}: Pick<PackingCheckProps, 'estimate' | 'onSelect'> & { field: PackingAnswerField }) {
  const group = useId();
  const large = field === 'largeItemStatus';
  const answers = large ? largeItemAnswers : looseItemAnswers;
  return (
    <div
      className={
        large
          ? 'sg:grid sg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] sg:gap-2'
          : 'sg:grid sg:grid-cols-[1fr_1fr_1.25fr] sg:gap-2'
      }
    >
      {answers.map((answer) => (
        <ChoiceInput
          key={answer}
          type="radio"
          name={group}
          value={answer}
          checked={answer === estimate[field]}
          onChange={() => onSelect(field, answer)}
        >
          {packingAnswerLabel(field, answer, estimate)}
        </ChoiceInput>
      ))}
    </div>
  );
}

function LargeItems({ estimate, onSelect }: Pick<PackingCheckProps, 'estimate' | 'onSelect'>) {
  return (
    <fieldset data-packing-group="largeItemStatus" className="sg:m-0 sg:min-w-0 sg:border-0 sg:p-0">
      <legend className="sg:mb-2 sg:p-0 sg:text-note sg:font-label sg:break-keep sg:[@media(max-height:620px)]:sr-only">
        큰 짐 목록
      </legend>
      <Answers field="largeItemStatus" estimate={estimate} onSelect={onSelect} />
    </fieldset>
  );
}

function LooseItems({
  estimate,
  onSelect,
  onBoxCount,
  onBreakdown,
  layout = 'panel',
}: PackingCheckProps & { layout?: 'panel' | 'form' }) {
  const [split,setSplit] = useState(Boolean(estimate.looseBreakdown));
  const withBoxes = estimate.looseItemStatus === '있어요';
  const form = layout === 'form';
  return (
    <fieldset data-packing-group="looseItemStatus" className="sg:m-0 sg:min-w-0 sg:border-0 sg:p-0">
      <legend className="sg:sr-only">옷·책·주방용품 등 잔짐이 있나요?</legend>
      {split ? <InlineLooseBreakdown detail={estimate.looseBreakdown} onChange={onBreakdown}/> :
      <div
        className={
          form
            ? 'sg:grid sg:grid-cols-[4.5em_minmax(0,1fr)] sg:items-center sg:gap-x-2 sg:gap-y-1 sg:text-note sg:[&>div>label]:px-0.5! sg:[&>div]:gap-1 sg:[&>div:first-of-type]:grid-cols-[1fr_1fr_1.5fr] sg:@max-[15rem]/cargo:grid-cols-1'
            : 'sg:grid sg:gap-2'
        }
      >
        {form && (
          <span aria-hidden="true" className="sg:font-label sg:break-keep">
            옷·책 등 잔짐
          </span>
        )}
        <Answers field="looseItemStatus" estimate={estimate} onSelect={onSelect} />
        {/* Keep the choice targets fixed. Tab advances from the options to the
              count, and typing zero does not remove the focused field. */}
        <div
          className={
            form
              ? 'sg:col-span-full sg:hidden sg:focus-within:block sg:data-[count=true]:block'
              : 'sg:group/boxes sg:row-start-1 sg:grid sg:min-h-[46px] sg:items-center'
          }
          data-count={withBoxes}
        >
          <div className={withBoxes ? undefined : 'sg:hidden sg:focus-within:block'}>
            <BoxCountField variant="inline" count={boxCountValue(estimate)} onChange={onBoxCount} />
          </div>
          {!form && !withBoxes && (
            <span
              aria-hidden="true"
              className="sg:text-note sg:font-label sg:break-keep sg:group-focus-within/boxes:hidden"
            >
              옷·책·주방용품 등 잔짐이 있나요?
            </span>
          )}
        </div>
      </div>}
      <Button variant="link" type="button" onClick={()=>setSplit(!split)}>
        {split ? '전체 박스 수로 입력' : '포장한 박스와 남은 짐 나눠 세기'}
      </Button>
    </fieldset>
  );
}

export function PackingCheck(props: PackingCheckProps) {
  const { estimate } = props;
  if (!isHouseholdPacking(estimate)) return null;
  const answers = packingAnswers(estimate);
  return (
    <details className="sg:group/packing sg:mt-2 sg:border-t sg:border-divider sg:pt-1">
      <DisclosureSummary className="sg:text-base">
        <span className="sg:grid sg:min-w-0 sg:gap-1">
          큰 짐·잔짐 확인
          {answers.length > 0 && (
            <span className="sg:flex sg:flex-wrap sg:gap-x-3 sg:text-note sg:font-normal sg:text-muted sg:group-open/packing:hidden">
              {answers.map((answer) => (
                <span key={answer}>{answer}</span>
              ))}
            </span>
          )}
        </span>
      </DisclosureSummary>
      <div className="sg:grid sg:gap-4 sg:pt-2 sg:pb-3 sg:[@media(max-height:620px)]:gap-2 sg:[@media(max-height:620px)]:py-1">
        <LargeItems {...props} />
        <LooseItems {...props} />
      </div>
    </details>
  );
}

PackingCheck.LargeItems = LargeItems;
PackingCheck.LooseItems = LooseItems;
