import type { ReactNode } from 'react';
import { CargoDescription } from '../../../entities/inventory/ui/CargoDescription';
import { CargoRows } from '../../../entities/inventory/ui/CargoRows';
import type { comparedPlans } from '../adapter/comparison';

type Comparison = ReturnType<typeof comparedPlans>;

function Difference({ children, values }: { children: ReactNode; values: Comparison['amount'] }) {
  return (
    <div className="different sg:grid sg:gap-1 sg:border-b sg:border-divider sg:py-3">
      <dt className="sg:text-note sg:font-action sg:text-muted">{children}</dt>
      <dd className="sg:m-0 sg:grid sg:grid-cols-2 sg:gap-x-4 sg:text-[15px] sg:leading-normal sg:font-action sg:whitespace-pre-line sg:tabular-nums">
        <span className="sg:text-ink">
          <span className="sg:sr-only">현재 </span>
          {values.current || '—'}
        </span>
        <span className="sg:text-muted">
          <span className="sg:sr-only">저장 당시 </span>
          {values.saved || '—'}
        </span>
      </dd>
    </div>
  );
}

function CommonConditions({ comparison }: { comparison: Comparison }) {
  return (
    <>
      <dl className="sg:m-0 sg:grid sg:gap-3 sg:py-3 sg:text-note sg:leading-normal">
        {comparison.common.map((row) => (
          <div key={row.label} className="sg:grid sg:grid-cols-[5.5rem_minmax(0,1fr)] sg:gap-x-2">
            <dt className="sg:font-action sg:text-muted">{row.label}</dt>
            <dd className="sg:m-0 sg:whitespace-pre-line">{row.current}</dd>
          </div>
        ))}
      </dl>
      {comparison.cargo.common.length > 0 && (
        <section className="sg:border-t sg:border-divider sg:pt-3">
          <h3 className="sg:mt-0 sg:mb-3 sg:text-note sg:font-label sg:text-muted">짐 목록</h3>
          <CargoRows items={comparison.cargo.common} />
        </section>
      )}
    </>
  );
}

export function PlanComparison({ comparison }: { comparison: Comparison }) {
  const { amount, changes, cargo, same } = comparison;
  return (
    <section className="side plan-side sg:mb-3 sg:min-w-0 sg:text-ink sg:break-keep sg:[overflow-wrap:anywhere]">
      {same ? (
        <>
          <div className="sg:mb-2 sg:grid sg:gap-1 sg:rounded-control sg:bg-paper sg:p-4">
            <span className="sg:text-note sg:font-action sg:text-muted">현재 견적과 같아요</span>
            <strong className="sg:text-[22px] sg:font-label sg:tabular-nums">{amount.current}</strong>
          </div>
          <CommonConditions comparison={comparison} />
        </>
      ) : (
        <>
          <div className="sg:sticky sg:top-0 sg:z-10 sg:before:absolute sg:before:inset-x-0 sg:before:-top-4 sg:before:h-4 sg:before:bg-surface sg:grid sg:grid-cols-2 sg:gap-x-4 sg:border-b sg:border-divider sg:bg-surface sg:pt-1 sg:pb-3 sg:text-note sg:font-action sg:text-muted">
            <div>
              현재
              <strong className="sg:mt-1 sg:block sg:text-[18px] sg:leading-tight sg:font-label sg:text-accent sg:tabular-nums sg:max-[360px]:text-base">
                {' '}
                {amount.current}
              </strong>
            </div>
            <div>
              저장 당시
              <strong className="sg:mt-1 sg:block sg:text-[18px] sg:leading-tight sg:font-label sg:text-ink sg:tabular-nums sg:max-[360px]:text-base">
                {' '}
                {amount.saved}
              </strong>
            </div>
          </div>
          <dl className="sg:m-0" aria-label="달라진 조건">
            {changes.map((row, index) => (
              <Difference key={index} values={row}>
                {row.label}
              </Difference>
            ))}
            {cargo.changes.map(({ item, values }, index) => (
              <Difference key={index} values={values}>
                <CargoDescription item={item} />
              </Difference>
            ))}
          </dl>
          {(comparison.common.length > 0 || cargo.common.length > 0) && (
            <section className="sg:mt-5">
              <h3 className="sg:m-0 sg:text-[16px] sg:font-label">같은 조건</h3>
              <CommonConditions comparison={comparison} />
            </section>
          )}
        </>
      )}
    </section>
  );
}
