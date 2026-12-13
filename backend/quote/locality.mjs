import { regionAliases, regionIndex } from './regions.mjs';
function isNearbyQuery(value) {
  return /.+(?:근처|주변|인근|부근|근방|일대)$/.test(value.trim());
}

// A district prefix can support a distance estimate without making a building an area.
function isLocalityQuery(value) {
  const query = value.normalize('NFC').trim();
  if (isNearbyQuery(query)) return true;
  if (regionIndex.has(query.replace(/\s/g, ''))) return true;
  if (Object.values(regionAliases).some((names) => names.includes(query))) return true;
  const pieces = query.split(/\s+/);
  const locality = /^[가-힣]+(?:\d+(?:[.·,]\d+)*)?(?:읍|면|동|리|가)$/;
  return (
    locality.test(pieces.at(-1)) &&
    pieces
      .slice(0, -1)
      .every(
        (part) =>
          regionIndex.has(part) ||
          Object.hasOwn(regionAliases, part) ||
          /^[가-힣]+(?:시|도|군|구|읍|면)$/.test(part),
      )
  );
}
export { isNearbyQuery, isLocalityQuery };
