import type { DirectionsProvider } from '../contracts/maps';

interface NaviSdk {
  isInitialized(): boolean;
  init(key: string): void;
  Navi: { start(params: { name: string; x: number; y: number; sX: number; sY: number; coordType: 'wgs84' }): void };
}

function getSdk() {
  return (window as Window & { Kakao?: NaviSdk }).Kakao;
}

export function kakaoNavigation(key?: string): DirectionsProvider['navigation'] {
  if (!key || typeof navigator === 'undefined' ||
      !(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))) return;
  let loading: Promise<NaviSdk> | undefined;
  async function load() {
    const installed = getSdk();
    if (installed?.Navi) return installed;
    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.1/kakao.min.js';
    script.integrity = 'sha384-OL+ylM/iuPLtW5U3XcvLSGhE8JzReKDank5InqlHGWPhb4140/yrBw0bg0y7+C9J';
    script.crossOrigin = 'anonymous';
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(Error('SDK timeout')), 12000);
        script.onload = () => { clearTimeout(timer); resolve(); };
        script.onerror = () => { clearTimeout(timer); reject(Error('SDK unavailable')); };
        document.head.append(script);
      });
      const sdk = getSdk();
      if (!sdk?.Navi) throw Error('Navi unavailable');
      return sdk;
    } catch (error) {
      script.remove();
      throw error;
    }
  }
  return {
    name: '카카오내비',
    async prepare() {
      const sdk = await (loading ??= load().catch(error => { loading = undefined; throw error; }));
      if (!sdk.isInitialized()) sdk.init(key);
      return ({ origin, destination }) => sdk.Navi.start({
        name: destination.label, x: destination.lon, y: destination.lat,
        sX: origin.lon, sY: origin.lat, coordType: 'wgs84',
      });
    },
  };
}
