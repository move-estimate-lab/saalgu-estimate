export function readRoute(result) {
  const route = result.routes?.[0];
  if (
    result.code !== 'Ok' ||
    !Number.isFinite(route?.distance) ||
    route.distance < 0 ||
    route.distance > 3000000 ||
    result.waypoints?.some((point) => point.distance > 5000)
  )
    throw Error('route unavailable');
  return {
    km: Math.round(route.distance / 100) / 10,
    geometry: route.geometry,
  };
}

export function readCoordinates(point) {
  if (!point || point.lat == null || point.lon == null || !String(point.lat).trim() || !String(point.lon).trim())
    throw Error('unknown address');
  const lat = Number(point.lat), lon = Number(point.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    throw Error('invalid coordinates');
  return { lat, lon };
}
