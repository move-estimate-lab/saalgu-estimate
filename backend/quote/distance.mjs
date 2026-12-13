import { tariff } from './tariff.mjs';
import { regionPoint } from "./regions.mjs";

// Match both endpoints and their precision. A change of neighbourhood invalidates a manual or mapped trip.
export function distanceEndpoints(x) {
  return {
    from: x.a0,
    to: x.a1,
    regional: !!(x.region0 || x.region1 || x.pending)
  };
}

export function recordedDistance(x) {
  const route = x.distance;
  const {
    from,
    to,
    regional
  } = distanceEndpoints(x);
  if (!from || !to || !route || route.from !== from || route.to !== to || !!route.regional !== regional) return null;
  return Number.isFinite(route.km) && route.km >= 0 && route.km <= 3000 ? route : null;
}

export function regionalEndpoints(x) {
  if (!x.a0 || !x.a1) return null;
  const a = regionPoint(x.a0),
    b = regionPoint(x.a1);
  if (!a || !b || a.lat === b.lat && a.lon === b.lon) return null;
  return [a, b];
}

export function straightKm(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function effectiveDistance(x) {
  const recorded = recordedDistance(x);
  if (recorded) return recorded;
  const points = regionalEndpoints(x);
  return points ? {
    km: straightKm(...points),
    source: 'straight'
  } : null;
}

export function distanceBasis(distance) {
  if (!distance) return tariff.distance.includedKm + 'km 초과 비용 제외';
  switch (distance.source) {
    case 'straight':
      return '지역 간 직선 약 ' + distance.km + 'km';
    case 'regionalRoad':
      return '지역 간 도로 약 ' + distance.km + 'km';
    case 'map':
      return '지도 경로 약 ' + distance.km + 'km';
    default:
      return '직접 입력 ' + distance.km + 'km';
  }
}

export function regionalEstimate(distance) {
  return ['straight', 'regionalRoad'].includes(distance?.source);
}
