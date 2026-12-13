import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { OptionButton } from '../../../shared/ui/OptionButton';

type CardProps = {
  recommended: boolean;
  grouped?: boolean;
  children: ReactNode;
};

export function ComparisonCard({ recommended, grouped, children }: CardProps) {
  return (
    <article
      className={
        'service-compare sg:my-0 sg:border-0 sg:border-t sg:border-divider sg:bg-transparent sg:py-2 sg:[@media(max-height:580px)]:py-0 sg:[&>p]:my-1 sg:[@media(max-height:580px)]:[&>p]:my-0 sg:[&>p]:ps-7 sg:[&>p]:text-[14px] sg:[&>p]:text-muted ' +
        (grouped ? 'packing-compare' : '')
      }
    >
      {recommended && (
        <b className="recommend-tag sg:mb-1 sg:inline-block sg:rounded-control sg:bg-peach sg:px-2 sg:py-1 sg:text-[13px] sg:font-label sg:text-accent">
          내 답변에 맞는 방식
        </b>
      )}
      {children}
    </article>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <div className="packing-heading sg:flex sg:min-h-8 sg:[@media(max-height:580px)]:min-h-7 sg:items-center sg:gap-2 sg:text-[16px] sg:font-label sg:[&_svg]:size-6">
      {children}
    </div>
  );
}

const rateLayout =
  'charge sg:relative sg:grid sg:min-h-touch sg:w-full sg:grid-cols-[minmax(0,1fr)_auto_1.6rem] sg:items-center sg:gap-x-1.5 sg:gap-y-0.5 sg:m-0 sg:rounded-control sg:border-0 sg:bg-transparent sg:pe-1 sg:ps-7 sg:py-2 sg:[@media(max-height:580px)]:py-1 sg:text-start sg:text-[15px] sg:[&_strong]:justify-self-end sg:[&_strong]:whitespace-nowrap sg:[&_strong]:text-[1em] sg:[&_strong]:font-label sg:[&_strong]:tabular-nums sg:[&_small]:col-span-full sg:[&_small]:text-[13px] sg:[&_small]:text-muted sg:[&_svg]:absolute sg:[&_svg]:start-0 sg:[&_svg]:size-5';

function Rate({
  fixed,
  grouped,
  children,
  className = '',
  ...button
}: ComponentPropsWithoutRef<'button'> & { fixed?: boolean; grouped?: boolean }) {
  const layout = rateLayout + (grouped ? ' packing-rate ' : ' ') + className;
  return fixed ? (
    <div className={layout}>{children}</div>
  ) : (
    <OptionButton {...button} variant="gridRow" className={layout}>
      {children}
    </OptionButton>
  );
}

function Action({ children }: { children: ReactNode }) {
  return (
    <span className="comparison-action sg:justify-self-center sg:whitespace-nowrap sg:text-[13px] sg:font-label sg:text-accent">
      {children}
    </span>
  );
}

ComparisonCard.Heading = Heading;
ComparisonCard.Rate = Rate;
ComparisonCard.Action = Action;
