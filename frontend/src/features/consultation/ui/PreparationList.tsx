import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { OptionButton } from '../../../shared/ui/OptionButton';
import type { Preparation } from '../preparation';

export function PreparationList({ tasks }: Pick<Preparation, 'tasks'>) {
  if (!tasks.length) return null;
  return (
    <section className="follow-up sg:min-w-0" aria-label="직접 확인하고 수정할 항목">
      <ul className="sg:m-0 sg:list-none sg:divide-y sg:divide-divider sg:p-0 sg:rounded-control sg:bg-surface">
        {tasks.map(({ label, target, hint }) => (
          <li key={label}>
            <OptionButton
              variant="listRow"
              data-act="reviewAnswer"
              data-value={target}
              aria-label={label + ' 수정'}
              className="sg:rounded-control sg:bg-transparent! sg:hover:bg-peach! sg:px-3! sg:py-3! sg:text-note! sg:[&_svg]:shrink-0 sg:[&_svg]:text-accent!"
            >
              <span className="sg:grid sg:min-w-0 sg:gap-1 sg:[overflow-wrap:anywhere]">
                <span className="sg:font-label">{label}</span>
                {hint && <span className="sg:font-normal sg:text-muted sg:leading-relaxed">{hint}</span>}
              </span>
              <ActionIcon name="next" />
            </OptionButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
