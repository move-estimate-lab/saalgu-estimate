import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { FloorEditor } from '../src/features/address/ui/FloorEditor';
import { TransportQuestion } from '../src/features/address/ui/AddressFields';
import { routeMaps } from '../src/app/route-maps';
import { kakaoNavigation } from '../src/features/address/providers/kakao-navi';
import { kakaoDirections } from '../src/features/address/providers/kakao';
import { locateTrip } from '../src/features/address/query/locate-trip';
import { routePreview } from '../src/features/address/ui/maps';

it('renders floor, carrying choice from the requested estimate copy', () => {
  const upstairs = { a0: '서울', a1: '수원', f0: '5', way0: '엘리베이터' };
  const ground = { a0: '대구', a1: '부산', f0: '1', way0: '계단' };

  const floor = (data: typeof ground) =>
    renderToStaticMarkup(<FloorEditor estimate={data} index={0} onChange={vi.fn()} onConfirm={vi.fn()} />);
  const transport = (data: typeof ground) =>
    renderToStaticMarkup(<TransportQuestion data={data} index={0} />);
  expect(floor(upstairs)).toContain('value="5"');
  expect(floor(ground)).toContain('value="1"');
  expect(transport(upstairs)).toContain('출발지 운반 방법');
  expect(transport(ground)).toContain('짐을 옮길 때 계단을 지나나요?');
});

it('uses the configured provider and omits directions when the destination is empty', () => {
  const maps = { ...routeMaps, directions: { ...kakaoDirections, name: '테스트 지도' } };
  expect(renderToStaticMarkup(routePreview({ a0: '서울', a1: '수원' }, maps))).toContain('테스트 지도에서 길찾기');
  expect(routePreview({ a0: '서울', a1: '', pending: true }, maps)).toBe('');
});

it('keeps the origin and destination in Kakao driving order and encodes URL delimiters', async () => {
  const trip = await locateTrip(async name => name === '시청/본관' ? { lat: 37.56, lon: 126.97 } : { lat: 37.39, lon: 127.11 },
    { origin: '시청/본관', destination: '판교,역' });
  expect(kakaoDirections.directionsUrl(trip)).toBe(
    'https://map.kakao.com/link/by/car/' + encodeURIComponent('시청/본관') + ',37.56,126.97/' + encodeURIComponent('판교 역') + ',37.39,127.11'
  );
});

it('enables native navigation only with a mobile client and app key, and passes both pins', async () => {
  const sdk = { init: vi.fn(), isInitialized: () => false, Navi: { start: vi.fn() } };
  try {
    vi.stubGlobal('navigator', { userAgent: 'Desktop', platform: 'MacIntel', maxTouchPoints: 0 });
    vi.stubGlobal('window', { Kakao: sdk });
    expect(kakaoNavigation('test-key')).toBeUndefined();
    vi.stubGlobal('navigator', { userAgent: 'Android', platform: 'Linux', maxTouchPoints: 5 });
    expect(kakaoNavigation()).toBeUndefined();
    const start = await kakaoNavigation('test-key')!.prepare();
    start({ origin: { label: '출발', lat: 37.56, lon: 126.97 }, destination: { label: '도착', lat: 37.39, lon: 127.11 } });
    expect(sdk.Navi.start).toHaveBeenCalledWith({ name: '도착', x: 127.11, y: 37.39, sX: 126.97, sY: 37.56, coordType: 'wgs84' });
  } finally { vi.unstubAllGlobals(); }
});
