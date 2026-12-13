import type { EstimateForm } from '../../../entities/estimate/model/form';
import {
  boxCountValue,
  looseItemAnswers,
  looseReplyLabel,
} from '../../../entities/inventory/model/packing-check';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { ReplyComposer } from '../../../shared/ui/ReplyComposer';
import { usePackingAnswers } from '../hooks/usePackingAnswers';
import { BoxCountField } from './BoxCountField';

export function LooseItemsReply({ estimate, onChange }: { estimate: EstimateForm; onChange: () => void }) {
  const { setBoxCount } = usePackingAnswers(estimate, onChange);
  const count = boxCountValue(estimate);
  return (
    <div className="sg:grid sg:gap-2 sg:[@media(max-height:540px)]:gap-1.5">
      <ReplyComposer>
        <BoxCountField count={count} onChange={setBoxCount} variant="reply" />
        <ReplyComposer.Send
          command="finishPackingInventory"
          label="잔짐 수량"
          disabled={count === undefined}
        />
      </ReplyComposer>
      <ReplyChoice data-act="countLoose" aria-haspopup="dialog">포장한 박스와 남은 짐 나눠 세기</ReplyChoice>
      <div className="sg:grid sg:grid-cols-[1fr_1.65fr] sg:gap-2 sg:[@media(max-height:540px)]:gap-1.5">
        {looseItemAnswers.map((value) => (
          <ReplyChoice
            key={value}
            className={value === '있어요' ? 'sg:col-span-full' : 'sg:px-3! sg:gap-1!'}
            data-act="answerPackingTurn"
            data-packing-field="looseItemStatus"
            data-value={value}
            aria-pressed={!estimate.looseBoxCount && estimate.looseItemStatus === value}
          >
            {looseReplyLabel(value)}
          </ReplyChoice>
        ))}
      </div>
    </div>
  );
}
