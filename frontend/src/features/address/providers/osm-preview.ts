import type { RouteMaps } from '../contracts/maps';
import { loadMapLibrary } from '../media/map-library';
import { drivingRoute } from '../query/routes';
import { names } from '@move-estimate-lab/quote-domain';

export const osmPreview: RouteMaps['preview'] = {
  async prepare({ origin, destination }) {
    await loadMapLibrary();
    const route = await drivingRoute([origin, destination], true);
    return {
      km: route.km,
      draw(box) {
        const map = L.map(box, {
          scrollWheelZoom: false,
          attributionControl: false,
        });
        try {
          L.control
            .attribution({
              prefix: false,
            })
            .addTo(map);
          L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            referrerPolicy: 'strict-origin',
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · OSRM',
          }).addTo(map);
          const line = L.geoJSON(route.geometry, {
            style: {
              color: '#ea5425',
              weight: 5,
            },
          });
          map.fitBounds(line.getBounds(), {
            padding: [44, 50],
            maxZoom: 16,
          });
          line.addTo(map);
          [origin, destination].forEach((point, i) =>
            L.circleMarker([point.lat, point.lon], {
              color: '#fff',
              fillColor: i ? '#e34d20' : '#196c54',
              fillOpacity: 1,
              radius: 8,
            })
              .addTo(map)
              .bindTooltip(names[i], {
                permanent: true,
                direction: i ? 'bottom' : 'top',
              }),
          );
          return map;
        } catch (error) {
          map.remove();
          throw error;
        }
      },
    };
  },
};
