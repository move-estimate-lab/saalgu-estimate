import { routeDistanceLabel } from '../services/route-distance';
import { focusPoint } from '../../../shared/browser/focus';
import type { RouteMaps } from '../contracts/maps';
import { locateTrip } from '../query/locate-trip';
import { distanceEndpoints } from '@move-estimate-lab/quote-domain';
import { reveal } from '../../shell/controller/reading-position';

let displayedRoute;

function refreshRoutePreview(d) {
  if (displayedRoute && (!displayedRoute.box.isConnected || displayedRoute.distance !== d.distance)) {
    const { map, box, button, status } = displayedRoute;
    displayedRoute = null;
    map.remove();
    box.classList.remove('visible-map');
    box.replaceChildren();
    status.textContent = '';
    button.querySelector('span').textContent = '예상 경로 보기';
    button.hidden = false;
  }
  const distance = document.querySelector<HTMLElement>('#routeDistance');
  if (distance) distance.textContent = routeDistanceLabel(d);
}

async function showMap(button, getPageEstimate, onDistanceChanged, maps: RouteMaps) {
  const d = getPageEstimate();
  const status = document.querySelector<HTMLElement>('#mapStatus'),
    box = document.querySelector<HTMLElement>('#map'),
    addresses = [d.a0, d.a1],
    initialDistance = d.distance;
  if (button.getAttribute('aria-disabled') === 'true') return;
  let map;
  const label = button.querySelector('span');
  button.setAttribute('aria-disabled', 'true');
  label.textContent = '예상 경로 확인 중…';
  focusPoint(button);
  try {
    const trip = await locateTrip(maps.lookup, { origin: addresses[0], destination: addresses[1] });
    if (!box.isConnected) return;
    const route = await maps.preview.prepare(trip);
    if (!box.isConnected) return;
    if (
      getPageEstimate() !== d ||
      d.distance !== initialDistance ||
      d.a0 !== addresses[0] ||
      d.a1 !== addresses[1]
    ) {
      label.textContent = '경로 다시 보기';
      return;
    }
    box.classList.add('visible-map');
    map = route.draw(box);
    d.distance = {
      ...distanceEndpoints(d),
      km: route.km,
      source: d.pending || d.region0 || d.region1 ? 'regionalRoad' : 'map',
    };
    displayedRoute = {
      map,
      box,
      button,
      status,
      distance: d.distance,
    };
    onDistanceChanged();
    status.textContent =
      '예상 경로 · 약 ' + route.km.toFixed(1) + 'km';
    const viewing = document.activeElement === button && button.getClientRects().length;
    button.hidden = true;
    if (viewing) {
      focusPoint(status);
      reveal(status, {
        following: box.offsetHeight,
      });
    }
  } catch {
    map?.remove();
    box.classList.remove('visible-map');
    box.replaceChildren();
    label.textContent = '경로를 찾지 못했어요 · 재시도';
  } finally {
    button.removeAttribute('aria-disabled');
  }
}

export { refreshRoutePreview, showMap };
