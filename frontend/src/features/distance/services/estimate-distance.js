import { distanceEndpoints } from '@move-estimate-lab/quote-domain';

export function manualDistance(data, kilometers) {
  if (kilometers === '') return null;
  return { ...distanceEndpoints(data), km: Number(kilometers), source: 'manual' };
}

// A road estimate belongs to the endpoints the customer approved, including their regional precision.
export function matchesDistanceRequest(data, priorDistance, endpoints) {
  return (
    data.distance === priorDistance &&
    data.a0 === endpoints.from &&
    data.a1 === endpoints.to &&
    distanceEndpoints(data).regional === endpoints.regional
  );
}
