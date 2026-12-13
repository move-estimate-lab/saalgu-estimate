async function readMapJson(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw Error('map unavailable');
  return response.json();
}
export async function fetchRoute(points, geometry = false) {
  const path = points.map((p) => Number(p.lon).toFixed(5) + ',' + Number(p.lat).toFixed(5)).join(';');
  const result = await readMapJson(
    'https://router.project-osrm.org/route/v1/driving/' +
      path +
      '?overview=' +
      (geometry ? 'full&geometries=geojson' : 'false'),
  );
  return result;
}

export async function fetchCoordinates(address) {
  const params = new URLSearchParams({
    format: 'json',
    countrycodes: 'kr',
    limit: '1',
    q: address,
  });
  const [point] = await readMapJson('https://nominatim.openstreetmap.org/search?' + params);
  return point;
}
