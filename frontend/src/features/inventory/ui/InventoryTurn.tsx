import { inventoryTurns } from '../../../entities/inventory/model/turns';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { QuestionActions } from '../../../shared/ui/QuestionActions';
import { movingIllustration } from '../../shell/ui/art';
import { inventoryReply } from '../adapter/inventory-reply';

export function InventoryTurn({ estimate }: { estimate: EstimateForm }) {
  const reply = inventoryReply(estimate);
  return (
    <>
      <OptionButton
        variant="row"
        data-act={inventoryTurns.cargo.command}
        aria-haspopup="dialog"
        aria-label={reply.open}
        aria-describedby="cargo-preview"
        className="sg:min-h-[76px] sg:shadow-sm sg:[&>svg:first-child]:size-10 sg:max-[359px]:px-2! sg:max-[359px]:gap-2! sg:[&>svg:last-child]:ml-auto sg:[&>svg:last-child]:size-5 sg:[&>svg:last-child]:text-accent sg:[&>svg]:shrink-0"
      >
        {movingIllustration('cargo')}
        <span className="sg:grid sg:min-w-0 sg:gap-0.5 sg:break-keep sg:[overflow-wrap:anywhere]">
          <span className="sg:text-[17px] sg:font-label">{reply.open}</span>
          <span id="cargo-preview" className="sg:text-note sg:font-normal sg:text-muted">{reply.preview}</span>
        </span>
        <ActionIcon name={reply.hasItems ? 'next' : 'add'} />
      </OptionButton>
      {reply.hasItems ? (
        <ReplyChoice data-act={reply.confirm}>{reply.label}</ReplyChoice>
      ) : (
        <QuestionActions label="짐 목록 답변">
          {reply.confirm && <OptionButton variant="quick" data-act={reply.confirm}>{reply.label}</OptionButton>}
          <OptionButton variant="quick" data-act={reply.defer} data-defer-items="">
            나중에 정할게요
          </OptionButton>
        </QuestionActions>
      )}
    </>
  );
}
