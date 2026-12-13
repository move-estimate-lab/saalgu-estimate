import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { Button } from '../../../shared/ui/Button';

// Account for the on-screen keyboard on mobile and keep desktop results in one reading column.
export const postalDialogLayout = [
  'sg:fixed sg:inset-x-0 sg:top-[var(--postal-top,0px)] sg:bottom-auto sg:m-0 sg:box-border sg:w-full sg:max-w-none sg:h-[var(--postal-height,100dvh)] sg:max-h-none sg:overflow-hidden sg:overscroll-contain',
  'sg:rounded-none sg:border-0 sg:bg-surface sg:text-ink sg:p-[env(safe-area-inset-top)_env(safe-area-inset-right)_env(safe-area-inset-bottom)_env(safe-area-inset-left)] sg:open:flex sg:open:flex-col sg:backdrop:bg-surface',
  'sg:md:inset-0 sg:md:m-auto sg:md:h-[min(76dvh,650px)] sg:md:w-[min(94vw,540px)] sg:md:rounded-[20px] sg:md:shadow-[0_18px_55px_rgb(28_30_34/0.15)] sg:md:backdrop:bg-[rgb(35_37_40/0.32)]',
  // Retain the heading position when the provider fails and only the manual action is left.
  'sg:has-[.lookup-unavailable]:h-fit! sg:has-[.lookup-unavailable]:max-h-[var(--postal-height,100dvh)] sg:has-[.lookup-unavailable]:rounded-b-[20px] sg:has-[.lookup-unavailable]:backdrop:bg-ink/35!',
  'sg:md:has-[.lookup-unavailable]:mt-[max(12dvh,calc(50dvh-325px))]!',
].join(' ');

// The browser's top layer makes the page inert while the composer and price dock stay in place.
export function PostalLookupHost() {
  return (
    <LiveRegion>
      <dialog id="postalLookup" aria-labelledby="postalLookupTitle" className={postalDialogLayout} />
    </LiveRegion>
  );
}

export function PostalDialogHeading({
  label,
  id,
  onClose,
}: {
  label: string;
  id?: string;
  onClose?: () => void;
}) {
  return (
    <div className="postal-bar sg:flex sg:min-h-[58px] sg:shrink-0 sg:items-center sg:justify-between sg:gap-3 sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:pr-2 sg:pl-5">
      <h2 id={id} className="sg:m-0 sg:text-[18px] sg:font-semibold sg:text-ink">
        {label} 주소 검색
      </h2>
      <Button
        type="button"
        variant="text"
        size="icon"
        shape="round"
        data-act={onClose ? undefined : 'closeLookup'}
        onClick={onClose}
        aria-label="주소 검색 닫기"
      >
        <ActionIcon name="close" />
      </Button>
    </div>
  );
}
export function PostalFallback({ onManual }: { onManual: () => void }) {
  return <>
    주소 검색에 연결하지 못했어요.
    <Button type="button" variant="accent" className="sg:mt-3 sg:w-full" onClick={onManual}>
      직접 입력
    </Button>
  </>;
}

export const postalFrameLayout = 'sg:block sg:h-full sg:min-h-0 sg:w-full sg:flex-1 sg:border-0';
