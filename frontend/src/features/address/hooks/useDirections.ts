import { useRef, useState } from 'react';
import type { DrivingTrip, RouteMaps } from '../contracts/maps';
import { locateTrip } from '../query/locate-trip';

type Target = 'map' | 'navigation';
export function useDirections(maps: RouteMaps, addresses: { origin: string; destination: string }) {
  const trip = useRef<DrivingTrip | null>(null);
  const startNavigation = useRef<((trip: DrivingTrip) => void) | null>(null);
  const busy = useRef(false);
  const [loading, setLoading] = useState<Target | null>(null);
  const [problem, setProblem] = useState<'location' | 'navigation' | null>(null);
  const [ready, setReady] = useState(false);
  async function open(target: Target, trigger: HTMLButtonElement) {
    if (busy.current) return;
    setProblem(null);
    busy.current = true;
    setLoading(target);
    const visible = () => trigger.isConnected && !!trigger.closest('details[open]');
    try {
      const route = trip.current ?? await locateTrip(maps.lookup, addresses);
      trip.current = route;
      if (!visible()) return;
      if (target === 'map') {
        window.location.assign(maps.directions.directionsUrl(route));
      } else if (startNavigation.current) {
        startNavigation.current(route);
      } else if (maps.directions.navigation) {
        startNavigation.current = await maps.directions.navigation.prepare();
        setReady(true);
      }
    } catch {
      if (visible()) setProblem(trip.current && target === 'navigation' ? 'navigation' : 'location');
    } finally {
      busy.current = false;
      setLoading(null);
    }
  }
  return { open, loading, problem, ready };
}
