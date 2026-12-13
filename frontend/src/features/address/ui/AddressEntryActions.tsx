import type { ReactNode } from 'react';
import type { StopNumber } from '../../../entities/estimate/model/form';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';
import { QuestionActions } from '../../../shared/ui/QuestionActions';

export function AddressSearchTrigger({
  address,
  searchLabel = '주소 검색',
  variant = 'field',
  onSearch,
}: {
  address?: string;
  searchLabel?: string;
  variant?: 'field' | 'action';
  onSearch?: () => void;
}) {
  if (variant === 'action')
    return (
      <Button
        type="button"
        variant="assist"
        className="address-search-trigger"
        data-act={onSearch ? undefined : 'openAddressSearch'}
        onClick={onSearch}
        aria-haspopup="dialog"
      >
        <ActionIcon name="search" />
        {searchLabel}
      </Button>
    );
  return (
    <Button
      variant="secondary"
      type="button"
      className="address-search-trigger sg:m-0 sg:flex sg:items-center sg:[&>svg]:shrink-0 sg:[&>svg]:text-accent sg:w-full sg:gap-2.5 sg:text-left"
      data-act={onSearch ? undefined : 'openAddressSearch'}
      onClick={onSearch}
      aria-label={searchLabel}
      aria-description={address || undefined}
      aria-haspopup="dialog"
    >
      <ActionIcon name="search" />
      <span className="sg:min-w-0 sg:text-left sg:[overflow-wrap:anywhere]">
        {address || '도로명 또는 건물명 검색'}
      </span>
    </Button>
  );
}

export function StreetActions({ children }: { children: ReactNode }) {
  return (
    <QuestionActions label="주소 선택" className="address-actions">
      {children}
    </QuestionActions>
  );
}

export function DeferStreet({
  index,
  selected,
  onDefer,
}: {
  index: StopNumber;
  selected?: boolean;
  onDefer?: () => void;
}) {
  return (
    <Button
      type="button"
      variant="assist"
      className="pending-link sg:break-keep"
      data-act={onDefer ? undefined : index === 1 ? 'pending' : 'deferOrigin'}
      onClick={onDefer}
      aria-pressed={selected}
    >
      <ActionIcon name={selected ? 'check' : 'clock'} />
      나중에 입력할게요
    </Button>
  );
}

export function AddressAlternatives({
  destination,
  layout = 'row',
  onManual,
  onDefer,
  showManual = true,
  showDefer = true,
}: {
  destination: boolean;
  layout?: 'row' | 'inline';
  onManual?: () => void;
  onDefer?: () => void;
  showManual?: boolean;
  showDefer?: boolean;
}) {
  if (!showManual && !showDefer) return null;
  return (
    <QuestionActions
      label="주소 입력 방법"
      className={
        layout === 'inline'
          ? 'address-actions sg:items-center sg:[&_button]:rounded-control sg:[&_button]:hover:bg-peach'
          : 'address-actions sg:gap-3'
      }
    >
      {showManual && (
        <Button
          type="button"
          variant={layout !== 'row' ? 'link' : 'accent'}
          size="compact"
          data-act={onManual ? undefined : 'manualAddress'}
          onClick={onManual}
          className="address-manual sg:inline-flex sg:items-center sg:justify-center sg:gap-1.5"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          >
            <path d="m4 16-.6 4.6L8 20 19.1 8.9l-4-4L4 16Z" />
            <path d="m13.8 6.2 4 4" />
          </svg>
          직접 입력
        </Button>
      )}
      {showDefer && (
        <Button
          type="button"
          variant="text"
          className="pending-link sg:text-center"
          data-act={onDefer ? undefined : destination ? 'pending' : 'deferOrigin'}
          onClick={onDefer}
        >
          나중에 입력
        </Button>
      )}
    </QuestionActions>
  );
}
