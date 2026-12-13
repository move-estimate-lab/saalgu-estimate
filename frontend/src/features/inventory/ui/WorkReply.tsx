import { inventoryTurns } from '../../../entities/inventory/model/turns';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { QuestionActions } from '../../../shared/ui/QuestionActions';
import type { workPrompt } from '../../../entities/inventory/adapter/work-options';

export function WorkReply({ prompt }: { prompt: ReturnType<typeof workPrompt> }) {
  return (
    <>
      <ReplyChoice data-act={inventoryTurns.itemWork.command} aria-haspopup="dialog">
        <span className="sg:grid sg:gap-1">
          <span>{prompt.action}</span>
          {prompt.examples && (
            <span className="sg:whitespace-pre-line sg:text-note sg:font-normal sg:text-muted">
              {prompt.examples}
            </span>
          )}
        </span>
      </ReplyChoice>
      {prompt.pending ? (
        <>
          <ReplyChoice data-act="prepareWork">직접 준비할게요</ReplyChoice>
          <QuestionActions label="추가 작업 여부">
            <OptionButton variant="quick" data-act="noWork">
              필요 없어요
            </OptionButton>
            <OptionButton variant="quick" data-act="deferWork">
              잘 모르겠어요
            </OptionButton>
          </QuestionActions>
        </>
      ) : (
        <ReplyChoice data-act="keepWork">
          <ActionIcon name="check" />
          이대로 할게요
        </ReplyChoice>
      )}
    </>
  );
}
