import type { Preparation } from '../preparation';

export function PreparationCue({ task }: { task: Preparation['tasks'][number] }) {
  return (
    <span className="sg:flex sg:min-w-0 sg:flex-wrap sg:items-baseline sg:gap-x-2 sg:@max-[19rem]/estimate:gap-x-1.5 sg:gap-y-0.5 sg:break-keep sg:text-note sg:leading-snug sg:[overflow-wrap:anywhere]">
      <span className="sg:font-label sg:text-ink">{task.short}</span>
      {task.cue && <span className="sg:font-normal sg:text-muted sg:@max-[19rem]/estimate:text-[13px]">{task.cue}</span>}
    </span>
  );
}
