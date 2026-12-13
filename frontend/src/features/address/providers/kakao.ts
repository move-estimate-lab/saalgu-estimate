import type { DirectionsProvider, RouteStop } from '../contracts/maps';

function waypoint(stop: RouteStop) {
  // Kakao reserves commas for coordinate separators.
  return [encodeURIComponent(stop.label.replaceAll(',', ' ')), stop.lat, stop.lon].join(',');
}

export const kakaoDirections: DirectionsProvider = {
  name: '카카오맵',
  directionsUrl: ({ origin, destination }) =>
    'https://map.kakao.com/link/by/car/' + waypoint(origin) + '/' + waypoint(destination),
  searchUrl: address => 'https://map.kakao.com/link/search/' + encodeURIComponent(address),
};
