import { PostalDialogHeading, PostalFallback, postalDialogLayout, postalFrameLayout } from './PostalDialog';
import { AddressSearchTrigger } from './AddressEntryActions';
import type { PostalSelection } from '../adapter/postal-selection';
import { usePostalDialog } from '../hooks/usePostalDialog';

export function PostalAddressSearch({
  search,
  variant = 'field',
  onSelect,
  onManual,
}: {
  search: { query: string; label: string; manual?: boolean };
  variant?: 'field' | 'action';
  onSelect: (place: PostalSelection) => void;
  onManual: () => void;
}) {
  const { label, query, manual } = search;
  const lookup = usePostalDialog({ query, onSelect, onManual });
  return (
    <>
      <AddressSearchTrigger
        variant={variant}
        address={manual ? undefined : query}
        searchLabel={variant === 'action' ? '주소 검색' : label + ' 주소 검색'}
        onSearch={lookup.open}
      />
      <dialog
        ref={lookup.dialog}
        onCancel={(event) => {
          event.preventDefault();
          event.stopPropagation();
          lookup.close();
        }}
        className={'case-postal-dialog ' + postalDialogLayout}
        aria-label={label + ' 주소 검색'}
      >
        <PostalDialogHeading label={label} onClose={lookup.close} />
        {lookup.unavailable && (
          <div role="status" className="sg:overflow-y-auto sg:px-5 sg:py-4 sg:text-note sg:text-muted">
            <PostalFallback onManual={lookup.switchToManual} />
          </div>
        )}
        <iframe
          className={lookup.unavailable ? 'lookup-unavailable sg:hidden' : postalFrameLayout}
          ref={lookup.frame}
          title={label + ' 주소 찾기'}
          onLoad={lookup.start}
        />
      </dialog>
    </>
  );
}
