import type { ReactNode } from 'react';

function ReviewRoute({ children }: { children: ReactNode }) {
  return (
    <section
      className="review-route sg:[--row-centre:16px] sg:has-[.unit-shortcut]:[--row-centre:22px] sg:has-[.empty-stop]:[--row-centre:22px] sg:my-2 sg:min-w-0 sg:[&>.review-stop-row]:ms-5 sg:[&>.review-stop-row]:border-t sg:[&>.review-stop-row]:border-divider"
      aria-label="이동 경로"
    >
      {children}
    </section>
  );
}

function Stop({ children, origin }: { children: ReactNode; origin: boolean }) {
  return (
    <div className="stop sg:relative sg:flow-root sg:break-inside-avoid sg:ps-5 sg:pb-3 sg:has-[.empty-stop]:pb-0">
      <span
        className={
          'route-rail sg:pointer-events-none sg:absolute sg:start-[5px] sg:top-[var(--row-centre)] sg:w-[2px] sg:before:absolute sg:before:-start-[5px] sg:before:-top-[6px] sg:before:size-3 sg:before:rounded-full sg:before:border-2 sg:before:border-solid sg:before:content-[""] ' +
          (origin
            ? 'sg:h-full sg:bg-field sg:before:bg-focus sg:before:border-focus'
            : 'sg:before:bg-surface sg:before:border-ink')
        }
        aria-hidden="true"
      />
      {children}
    </div>
  );
}

ReviewRoute.Stop = Stop;
export { ReviewRoute };
