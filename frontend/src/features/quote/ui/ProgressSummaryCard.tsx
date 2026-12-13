import type { ProgressSummary } from '../adapter/progress-summary';
import { MovingDay } from '../../shell/ui/MovingDay';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { chargeRows } from './ChargeRows';
import type { EstimateForm } from '../../../entities/estimate/model/form';

export function ProgressSummaryCard({ summary, estimate }: { summary: ProgressSummary; estimate: EstimateForm }) {
  return (
    <section className="sg:break-keep sg:[overflow-wrap:anywhere]">
      {summary.welcome && <MovingDay />}
      <div className="sg:grid sg:gap-5 sg:p-6">
        {summary.welcome ? (
          <div className="sg:grid sg:gap-2">
            <h2 className="sg:m-0 sg:text-xl">우리 집 이사 견적</h2>
            <p className="sg:m-0 sg:text-muted sg:leading-relaxed">
              날짜나 주소를 아직 몰라도 괜찮아요.<br />견적을 저장하고 나중에 채워 보세요.
            </p>
          </div>
        ) : (
          <>
            {summary.conditions.length > 0 && (
              <div>
                <h2 className="sg:m-0 sg:mb-4 sg:flex sg:items-center sg:gap-2 sg:text-[18px] sg:[&_svg]:text-accent">
                  <ActionIcon name="box" /> 내 이사 정보
                </h2>
                <dl className="sg:m-0 sg:grid sg:gap-3">
                  {summary.conditions.map(({ label, value }) => (
                    <div key={label} className="sg:grid sg:grid-cols-[4.5rem_minmax(0,1fr)] sg:items-baseline sg:gap-2">
                      <dt className="sg:text-note sg:text-muted">{label}</dt>
                      <dd className="sg:m-0 sg:font-label"><UpdatedValue>{value}</UpdatedValue></dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {summary.costs && (
              <div className="sg:not-first:border-t sg:border-divider sg:not-first:pt-5">
                <h2 className="sg:m-0 sg:mb-2 sg:flex sg:items-center sg:gap-2 sg:text-[18px] sg:[&_svg]:text-accent">
                  <ActionIcon name="receipt" /> 비용 내역
                </h2>
                <div className="sg:text-[15px]">{chargeRows(summary.costs.lines, estimate)}</div>
              </div>
            )}
            {summary.excluded.length > 0 && (
              <div className="sg:grid sg:gap-1 sg:rounded-control sg:bg-peach sg:p-3 sg:text-note">
                <strong>별도 확인이 필요한 비용</strong>
                <span>{summary.excluded.join(' · ')}</span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
