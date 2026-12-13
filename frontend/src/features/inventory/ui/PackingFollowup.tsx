import { inventoryTurns } from '../../../entities/inventory/model/turns';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { largeItemAnswers, packingReply } from '../../../entities/inventory/model/packing-check';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';

export function PackingFollowup({ estimate }: { estimate: EstimateForm }) {
  return (
    <div className="sg:grid sg:gap-2">
      <ReplyChoice data-act={inventoryTurns.largeItemStatus.command} aria-haspopup="dialog">더 담을 짐이 있어요</ReplyChoice>
      {largeItemAnswers.map((value) => (
        <ReplyChoice
          key={value}
          data-act="answerPackingTurn"
          data-packing-field="largeItemStatus"
          data-value={value}
          aria-pressed={estimate.largeItemStatus === value}
        >
          {packingReply('largeItemStatus', value)}
        </ReplyChoice>
      ))}
    </div>
  );
}
