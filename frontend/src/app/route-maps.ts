import type { RouteMaps } from '../features/address/contracts/maps';
import { coordinates } from '../features/address/query/routes';
import { kakaoDirections } from '../features/address/providers/kakao';
import { kakaoNavigation } from '../features/address/providers/kakao-navi';
import { osmPreview } from '../features/address/providers/osm-preview';

export const routeMaps: RouteMaps = {
  lookup: coordinates,
  directions: { ...kakaoDirections, navigation: kakaoNavigation(import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY) },
  preview: osmPreview,
};
