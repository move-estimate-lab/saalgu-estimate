import { useEffect, useRef, useState } from 'react';
import { directorySearch, postalSearch } from '../query/postal-search';
import { appendPlaces, type AddressPlace, type LocalResults } from '../adapter/search-results';
import { notifySearchHost } from '../media/postal-messages';

export type InitialPlaceSearch = { query: string; results: LocalResults };
type Search = { query: string; page: number; places: AddressPlace[]; more: boolean };
const empty: Search = { query: '', page: 0, places: [], more: false };
export function usePlaceSearch(initial: InitialPlaceSearch, onUnavailable: (query: string) => void) {
  const [query, setQuery] = useState(initial.query);
  const [search, setSearch] = useState<Search>({
    query: initial.query,
    page: initial.query ? 1 : 0,
    places: initial.results.places,
    more: initial.results.more,
  });
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  function cancel() {
    clearTimeout(pending.current);
    request.current?.abort();
  }
  useEffect(() => cancel, []);
  async function load(value: string, page: number) {
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      const result =
        initial.results.provider === 'directory'
          ? await directorySearch(value, controller.signal)
          : await postalSearch(value, page, controller.signal);
      if (controller.signal.aborted) return;
      if (result.provider === 'postcode') {
        onUnavailable(value);
        return;
      }
      const places = page === 1 ? result.places : appendPlaces(search.places, result.places);
      setSearch({ query: value, page, places, more: result.more });
      notifySearchHost({ lookupQuery: value, resultCount: places.length });
    } catch {
      if (!controller.signal.aborted) onUnavailable(value);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  function input(value: string) {
    cancel();
    setLoading(false);
    setQuery(value);
    setSearch(empty);
    notifySearchHost({ lookupQuery: value });
    if (!composing.current && value.trim()) pending.current = setTimeout(() => void load(value.trim(), 1), 350);
  }
  function submit(page = 1) {
    if (composing.current || !query.trim()) return;
    cancel();
    void load(query.trim(), page);
  }
  function startComposing() {
    composing.current = true;
    cancel();
    setLoading(false);
  }
  function endComposing(value: string) {
    composing.current = false;
    input(value);
  }
  // A search term (e.g. a building name) is not itself a selected address.
  // Keep manual entry stable while typing and offer the literal text only
  // once the directory has returned no match for this exact query.
  const noMatches = !loading && Boolean(search.query) && !search.places.length && search.query === query.trim();
  const directory = initial.results.provider === 'directory';
  const manual = {
    open: () => notifySearchHost({ manualEntry: true }),
    useTyped: directory && noMatches ? () => notifySearchHost({ address: search.query, manual: true }) : undefined,
  };
  return {
    query,
    input,
    search,
    submit,
    loading,
    startComposing,
    endComposing,
    noMatches,
    manual,
    directory,
    choose: (place: AddressPlace) => notifySearchHost(place.selection),
    attribution: directory && search.places.some((place) => place.selection.site.source === 'public-directory'),
  };
}
