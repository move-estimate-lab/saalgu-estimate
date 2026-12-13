import { effectiveDistance, distanceBasis } from '@move-estimate-lab/quote-domain';

function routeDistanceLabel(data) {
  const distance = effectiveDistance(data);
  if (!distance) return '이동 거리도 비용에 반영해요';
  return distanceBasis(distance);
}

export { routeDistanceLabel };
