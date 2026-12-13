import { matchesDistanceRequest } from '../../features/distance/services/estimate-distance';
import { distanceEndpoints, regionalEndpoints } from '@move-estimate-lab/quote-domain';
import { d } from '../../features/estimate/model/draft';
import { focusPoint } from '../../shared/browser/focus';
import { followQuestion } from '../../features/navigation/controller/follow-question';
import { drivingRoute } from '../../features/address/query/routes';
import { refreshPreview } from '../../features/consultation/refresh';
import { save } from '../persist-estimate';
import { closeTools, leaveTools } from '../tool-panels';
const distanceToolActions = {
  async regionalRoad({ button }) {
    const points = regionalEndpoints(d);
    if (!points || button.getAttribute('aria-disabled') === 'true') return;
    const initial = d.distance,
      endpoints = distanceEndpoints(d);
    const label = button.querySelector('span');
    button.setAttribute('aria-disabled', 'true');
    label.textContent = '도로 거리 확인 중…';
    focusPoint(button);
    try {
      const route = await drivingRoute(points);
      if (!button.isConnected || !matchesDistanceRequest(d, initial, endpoints)) {
        label.textContent = '조건이 바뀌었어요 · 다시 조회';
        return;
      }
      d.distance = {
        ...endpoints,
        km: route.km,
        source: 'regionalRoad',
      };
      refreshPreview();
      save();
      leaveTools(() => {
        closeTools();
        followQuestion(document.querySelector('.review-pricing'));
      });
    } catch {
      label.textContent = '경로를 찾지 못했어요 · 재시도';
    } finally {
      button.removeAttribute('aria-disabled');
    }
    return;
  },
  showRoute() {
    return leaveTools(() => {
      closeTools();
      const route = document.querySelector('.route-panel');
      if (!route) return;
      route.open = true;
      followQuestion(route);
    });
  },
};
export { distanceToolActions };
