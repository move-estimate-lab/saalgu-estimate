import { Button } from '../../../shared/ui/Button';
import { band } from '@move-estimate-lab/quote-domain';
import type { ReactNode } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { InventoryTarget } from '../../../entities/inventory/model/types';
import type { Preview } from '../../../entities/quote/contracts/preview';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { pickupError } from '../../../entities/schedule/services/storage';
import { compactPriceSummary, comparisonAmounts, dockAccessibleName, type CompactQuote } from '../services/compact-price';
import { CompactRates } from './CompactRates';
import { CompactPrice } from './CompactPrice';
import { PreviewRecovery, type PreviewState } from './preview-status';

export type PriceDockView =
  | { kind: 'address' | 'packing' | 'helper'; data: EstimateForm & InventoryTarget; quote: Preview | null }
  | (CompactQuote & { kind: 'schedule' | 'inventory' | 'estimate' | 'contact'; compareRates?: boolean });

type DockLabel = { title: string; contents: ReactNode; details?: string[] };

function label(view: PriceDockView, pending: boolean): DockLabel {
  switch (view.kind) {
    case 'address':
      return { title: '예상 비용 먼저 보기', contents: '예상 비용 먼저 보기 ›' };
    case 'packing':
      return { title: '다른 방식 비교', contents: <span>다른 방식 비교 ›</span> };
    case 'helper':
      return { title: '운반 비용 계산 기준', contents: <span>운반 비용 계산 기준 ›</span> };
    case 'contact':
    case 'estimate':
    case 'inventory':
    case 'schedule': {
      if (view.kind !== 'schedule' && pickupError(view.data))
        return {
          title: '보관 날짜 확인',
          details: ['수정 후 비용 계산'],
          contents: <b>보관 날짜 확인 ›</b>,
        };
      if (view.quote.rangeOnly && view.compareRates) {
        const rates = comparisonAmounts(view.quote.options);
        return {
          title: '방식별 예상 비용 보기',
          details: rates.map((rate) => rate.description),
          contents: <CompactRates rates={rates} pending={pending} />,
        };
      }
      if (view.quote.rangeOnly)
        return {
          title: '방식별 예상 비용 보기',
          contents: (
            <span className={view.kind === 'schedule' ? 'schedule-price' : undefined}>
              방식별 예상 비용 보기 ›
            </span>
          ),
        };

      const summary = compactPriceSummary(view);
      const body = <CompactPrice pending={pending} summary={summary} schedule={view.kind === 'schedule'} />;
      return {
        title: summary.amount + ' 비용 상세 보기',
        details: [summary.basis, summary.included, summary.exclusion],
        contents: view.kind !== 'schedule' ? <span>{body}</span> : body,
      };
    }
  }
}

// Leave room for two lines of fees while a quantity or its validation state changes.
const dockLayout = [
  'quote-dock sg:[&>.submission-error]:col-span-full sg:[&>.submission-error]:m-0 sg:[&>.submission-error]:py-1',
  'sg:group/dock sg:sticky sg:bottom-[var(--viewport-inset,0px)] sg:z-4 sg:mt-auto sg:grid sg:min-h-[74px]',
  'sg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sg:items-center sg:gap-3 sg:border-0 sg:border-t sg:border-solid',
  'sg:border-divider sg:bg-surface sg:px-4 sg:pt-2 sg:pb-[max(8px,env(safe-area-inset-bottom))]',
  'sg:lg:shrink-0 sg:lg:px-6 sg:lg:py-4 sg:lg:gap-2 sg:lg:[&_.dock-amount]:text-[1.35rem] sg:lg:[&_.dock-amount]:tabular-nums',
  'sg:[&.flow-dock]:static sg:[&.wide-lines]:grid-cols-1 sg:max-[360px]:gap-2 sg:max-[360px]:px-3',
  'sg:[[data-short-viewport]_&]:data-[layout=estimate]:min-h-14 sg:[[data-short-viewport]_&]:data-[layout=estimate]:py-1',
  'sg:data-[layout=inventory]:min-h-[calc(84px+max(8px,env(safe-area-inset-bottom)))]',
  'sg:[@media(max-height:540px)]:data-[layout=inventory]:min-h-[calc(72px+max(6px,env(safe-area-inset-bottom)))]',
  'sg:[@media(max-height:540px)]:data-[layout=inventory]:pt-1.5',
  'sg:[@media(max-height:540px)]:data-[layout=inventory]:pb-[max(6px,env(safe-area-inset-bottom))]',
  'sg:[@media(max-height:540px)]:data-[layout=inventory]:[&_.compact-price_small]:text-[13px]',
  'sg:[@media(max-height:620px)]:data-[layout=contact]:[&_.compact-price_small]:text-[13px]',
  'sg:[@media(max-height:450px)]:data-[layout=contact]:[&_.dock-open]:py-0!',
  'sg:[@media(max-height:450px)]:data-[layout=contact]:[&_.dock-step_button]:min-h-touch! sg:[@media(max-height:450px)]:data-[layout=contact]:[&_.dock-step_button]:py-1!',
  'sg:[@media(max-height:450px)]:data-[layout=contact]:min-h-14 sg:[@media(max-height:450px)]:data-[layout=contact]:pt-1 sg:[@media(max-height:450px)]:data-[layout=contact]:pb-[max(4px,env(safe-area-inset-bottom))]',
  'sg:[@media(max-height:540px)]:data-[layout=inventory]:[&_.compact-price_small]:leading-4',
].join(' ');

type Props = {
  view: PriceDockView;
  children?: ReactNode;
  unavailable?: boolean;
  readOnly?: boolean;
  status: PreviewState;
};

export function PriceDock({ view, children, readOnly = false, status, unavailable = false }: Props) {
  const pending = status === 'pending';
  const action = view.kind === 'address' || view.kind === 'packing' ? 'compare' : 'quote';
  const { title, contents, details = [] } = label(view, pending);
  const recovery =
    action === 'quote' && !unavailable && !readOnly && (status === 'failed' || status === 'offline');
  return (
    <div data-layout={view.kind} data-recovery={recovery || undefined} className={dockLayout}>
      {unavailable ? (
        <span className="sg:text-note sg:font-label sg:text-muted">예상 비용　—</span>
      ) : readOnly ? (
        <div className="dock-readonly sg:grid sg:gap-0.5 sg:[&_small]:text-muted sg:[&_strong]:text-ink">
          {view.quote && !view.quote.rangeOnly ? (
            <>
              <small>예상 금액</small>
              <strong>{band(view.quote)}</strong>
            </>
          ) : (
            <small>조건 확인 중</small>
          )}
        </div>
      ) : (
        <div className="sg:@container/amount sg:flex sg:min-w-0 sg:items-center sg:justify-between sg:gap-2 sg:group-has-[.dock-step:empty]/dock:col-span-full sg:group-has-[.dock-step_[data-act=findStep][hidden]]/dock:col-span-full sg:has-[.schedule-price]:col-span-full sg:group-has-[.dock-navigation:not(:empty)]/dock:col-span-1! sg:has-[.price-visible]:hidden">
          <Button
            type="button"
            variant="text"
            className="dock-open sg:px-0! sg:has-[[data-compact-rates]]:py-0! sg:flex sg:flex-1 sg:min-w-0 sg:items-center sg:text-start sg:break-keep sg:[overflow-wrap:anywhere] sg:[&.price-visible]:hidden sg:group-data-[recovery]/dock:@max-[15rem]/amount:hidden"
            data-tool={action}
            data-value=""
            aria-busy={pending || undefined}
            aria-label={dockAccessibleName(title, details, view.data, view.quote)}
          >
            {contents}
          </Button>
          {recovery && <PreviewRecovery status={status} quote={view.quote} />}
        </div>
      )}
      <LiveRegion>
        <div className="dock-step sg:group-has-[.dock-navigation:not(:empty)]/dock:hidden sg:min-w-0 sg:empty:hidden sg:has-[[data-act=findStep][hidden]]:hidden sg:group-has-[.schedule-price]/dock:hidden sg:group-has-[.price-visible]/dock:col-span-full sg:[&_button]:w-full sg:[&_button]:break-keep sg:[&_button]:[overflow-wrap:anywhere]" />
      </LiveRegion>
      {children && <div className="dock-navigation sg:min-w-0 sg:empty:hidden">{children}</div>}
    </div>
  );
}
