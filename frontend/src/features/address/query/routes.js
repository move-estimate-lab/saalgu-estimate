import { fetchCoordinates, fetchRoute } from '../api/maps';
import { readCoordinates, readRoute } from '../adapter/route';
export async function drivingRoute(points, geometry = false) {
  return readRoute(await fetchRoute(points, geometry));
}

const geocodes = new Map();
let queue = Promise.resolve();
let lastLookup = 0;
export function coordinates(address) {
  const cached = geocodes.get(address);
  if (cached) return cached;
  const pending = queue.then(async () => {
    const delay = 1100 - (Date.now() - lastLookup);
    if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
    lastLookup = Date.now();
    return readCoordinates(await fetchCoordinates(address));
  });
  geocodes.set(address, pending);
  queue = pending.then(() => {}, () => { geocodes.delete(address); });
  return pending;
}
