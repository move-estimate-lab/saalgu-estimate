import { usePlanChoice } from '../hooks/usePlanChoice';
import { Fragment, type ReactNode } from 'react';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { movingIllustration } from '../../shell/ui/art';

type Props = {
  choices: readonly (readonly [string, string, string])[];
  selected: string;
  editing?: boolean;
  children?: ReactNode;
};

export function ServiceChoices({ choices, selected, editing, children }: Props) {
  const choose = usePlanChoice();
  return (
    <div className="service-list scope-options sg:grid sg:gap-2">
      {choices.map(([type, title, detail]) => (
        <Fragment key={type}>
          <OptionButton
            variant="row"
            className="sg:[@media(510px<height<=680px)]:py-1.5! sg:[@media(max-height:510px)]:py-1! sg:[@media(max-height:680px)]:px-2.5! sg:[@media(max-height:680px)]:gap-2! sg:[&_.moving-illustration]:w-[42px] sg:[&_.moving-illustration]:h-9 sg:[&_.moving-illustration]:shrink-0 sg:[&_.cost-icon]:size-4 sg:[&_.cost-icon]:shrink-0"
            onClick={choose({ kind: 'scope', value: type })}
            data-key="type"
            data-value={type}
            aria-pressed={selected === type}
          >
            {movingIllustration(type)}
            <span className="sg:grid sg:min-w-0 sg:flex-1 sg:gap-1 sg:[@media(max-height:680px)]:gap-0">
              <b className="sg:break-keep sg:[overflow-wrap:anywhere] sg:text-[1.0625rem] sg:font-label">{title}</b>
              <small className="sg:text-sm sg:text-muted sg:break-keep sg:[overflow-wrap:anywhere]">{detail}</small>
            </span>
            {editing ? selected === type ? <ActionIcon name="check" /> : '' : <ActionIcon name="next" />}
          </OptionButton>
          {selected === type && children}
        </Fragment>
      ))}
    </div>
  );
}
