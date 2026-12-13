import type { DrivingTrip, RouteMaps } from '../contracts/maps';

export async function locateTrip(lookup: RouteMaps['lookup'], addresses: { origin: string; destination: string }): Promise<DrivingTrip> {
  const origin = await lookup(addresses.origin);
  const destination = await lookup(addresses.destination);
  return {
    origin: { ...origin, label: addresses.origin },
    destination: { ...destination, label: addresses.destination },
  };
}
