import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';
import { PreparationCue } from './PreparationCue';
import type { Preparation } from '../preparation';

export function PreparationShortcut({ task }: { task: Preparation['tasks'][number] }) {
  return (
    <Button
      type="button"
      variant="row"
      data-check-shortcut=""
      data-act="reviewAnswer"
      data-value={task.target}
      aria-label={task.label + ' 수정'}
      aria-description={task.cue}
      className="sg:flex sg:w-full sg:min-w-0 sg:items-center sg:justify-between sg:gap-1 sg:border-t! sg:border-divider! sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:border-t-0! sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:border-l! sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:pl-2! sg:px-0 sg:py-1.5 sg:text-start sg:[&_svg]:size-4 sg:[&_svg]:shrink-0 sg:[&_svg]:text-accent"
    >
      <PreparationCue task={task} />
      <ActionIcon name="next" />
    </Button>
  );
}
