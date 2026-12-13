import { Button } from '../../../shared/ui/Button';
import { TextInput } from '../../../shared/ui/TextInput';
import type { AddressPlace } from '../adapter/search-results';
import { usePlaceSearch, type InitialPlaceSearch } from '../hooks/usePlaceSearch';

function PlaceResult({ place, onSelect }: { place: AddressPlace; onSelect(place: AddressPlace): void }) {
  return (
    <li className="sg:border-0 sg:border-b sg:border-solid sg:border-divider">
      <Button
        type="button"
        variant="text"
        className="sg:grid sg:w-full sg:gap-1.5 sg:px-3 sg:py-4 sg:text-left sg:hover:bg-paper sg:active:bg-peach"
        onClick={() => onSelect(place)}
      >
        <strong className="sg:text-base sg:font-semibold sg:text-ink">{place.title}</strong>
        {place.addresses.map(({ label, text, number }) => (
          <span key={label} className="sg:flex sg:items-baseline sg:gap-2 sg:text-sm sg:text-muted">
            <span className="sg:shrink-0 sg:rounded-[4px] sg:bg-paper sg:px-1.5 sg:text-xs">{label}</span>
            <span className="sg:min-w-0 sg:break-keep sg:wrap-anywhere">
              {text}
              {number && (
                <>
                  {' '}
                  <span className="sg:whitespace-nowrap">{number}</span>
                </>
              )}
            </span>
          </span>
        ))}
      </Button>
    </li>
  );
}
export function PlaceSearch({
  initial,
  focus,
  onUnavailable,
}: {
  initial: InitialPlaceSearch;
  focus: boolean;
  onUnavailable: (query: string) => void;
}) {
  const {
    query,
    input,
    submit,
    search,
    loading,
    startComposing,
    endComposing,
    directory,
    noMatches,
    manual,
    choose,
    attribution,
  } = usePlaceSearch(initial, onUnavailable);
  return (
    <main className="sg:mx-auto sg:flex sg:h-full sg:max-w-[640px] sg:flex-col sg:bg-surface">
      <form
        role="search"
        className="sg:flex sg:shrink-0 sg:items-center sg:gap-2 sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:px-4 sg:py-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <TextInput
          type="search"
          autoFocus={focus}
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          maxLength={100}
          aria-label="주소 또는 장소명"
          placeholder={directory ? '도로명 또는 건물명' : '도로명, 지번 또는 장소명'}
          onCompositionStart={startComposing}
          onCompositionEnd={(event) => endComposing(event.currentTarget.value)}
          onChange={(event) => input(event.currentTarget.value)}
        />
        <Button
          type="submit"
          variant="primary"
          size="compact"
          className="sg:shrink-0"
          disabled={!query.trim() || loading}
        >
          검색
        </Button>
      </form>
      {directory && (
        <div className="sg:flex sg:shrink-0 sg:flex-wrap sg:items-center sg:justify-between sg:gap-x-1 sg:bg-paper sg:px-4 sg:text-note sg:text-muted">
          <span>공동주택·구청 검색</span>
          <Button type="button" variant="link" size="compact" onClick={manual.open}>
            직접 입력
          </Button>
        </div>
      )}
      <section
        aria-label="검색 결과"
        aria-busy={loading}
        className="sg:min-h-0 sg:flex-1 sg:overflow-y-auto sg:overscroll-contain sg:px-3"
      >
        <ul className="sg:m-0 sg:list-none sg:p-0">
          {search.places.map((place) => (
            <PlaceResult key={place.key} place={place} onSelect={choose} />
          ))}
        </ul>
        {search.more && (
          <Button
            type="button"
            variant="secondary"
            size="compact"
            className="sg:my-3 sg:w-full"
            disabled={loading}
            onClick={() => void submit(search.page + 1)}
          >
            검색 결과 더 보기
          </Button>
        )}
        <p role="status" className="sg:my-4 sg:text-center sg:text-note sg:text-muted sg:empty:hidden">
          {loading
            ? '검색 중…'
            : noMatches
              ? directory
                ? '일치하는 건물이 없어요.'
                : '검색 결과가 없어요. 도로명이나 동네 이름으로 다시 찾아보세요.'
              : ''}
        </p>
        {manual.useTyped && (
          <Button type="button" variant="secondary" size="compact" className="sg:w-full" onClick={manual.useTyped}>
            입력한 주소 사용
          </Button>
        )}
        {attribution && (
          <p className="sg:mx-3 sg:my-4 sg:text-xs sg:leading-relaxed sg:text-muted">
            한국부동산원 공동주택 단지 식별정보 · 2026.08 기준 · 검색용 가공
          </p>
        )}
      </section>
    </main>
  );
}
