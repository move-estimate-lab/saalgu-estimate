import {
  recordedDistance,
  effectiveDistance,
  isKnownService,
  distanceCharge,
  money,
  band,
} from '@move-estimate-lab/quote-domain';
export function compareRoadDistance(data, estimate) {
  const road = recordedDistance(data);
  if (road?.source !== 'regionalRoad') return null;
  const direct = {
    ...data,
    distance: null,
  };
  const straight = effectiveDistance(direct);
  if (!straight) return null;
  const total = isKnownService(data.type);
  const delta = distanceCharge(road.km) - distanceCharge(straight.km);
  const difference = delta
    ? '도로 기준이 ' + money(Math.abs(delta)) + (delta > 0 ? ' 높아요.' : ' 낮아요.')
    : '두 거리의 추가 요금이 같아요.';
  const amount = (route, plan) => (total ? band(estimate(plan)) : money(distanceCharge(route.km)));
  return {
    total,
    difference,
    rows: [
      { label: '직선', km: straight.km, amount: amount(straight, direct) },
      { label: '도로 (적용 중)', km: road.km, amount: amount(road, data) },
    ],
  };
}
