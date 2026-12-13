export interface RoutePoint {
  lat: number;
  lon: number;
}

export interface RouteStop extends RoutePoint {
  label: string;
}
export interface DrivingTrip {
  origin: RouteStop;
  destination: RouteStop;
}

export interface DirectionsProvider {
  name: string;
  directionsUrl: (trip: DrivingTrip) => string;
  searchUrl: (address: string) => string;
  navigation?: {
    name: string;
    prepare: () => Promise<(trip: DrivingTrip) => void>;
  };
}

export interface RouteMaps {
  lookup: (address: string) => Promise<RoutePoint>;
  directions: DirectionsProvider;
  preview: {
    prepare: (trip: DrivingTrip) => Promise<{
      km: number;
      draw: (box: HTMLElement) => { remove: () => void };
    }>;
  };
}
