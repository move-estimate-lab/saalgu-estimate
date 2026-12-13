interface PostcodeAnswer {
  userSelectedType: string;
  roadAddress: string;
  jibunAddress: string;
  address: string;
  buildingCode?: string;
  buildingName?: string;
  apartment?: string;
}
interface PostcodeOptions {
  width: string;
  height: string;
  minWidth: number;
  submitMode: boolean;
  focusInput: boolean;
  theme: Record<string, string>;
  onsearch(data: { q: string; count: number }): void;
  oncomplete(result: PostcodeAnswer): void;
}
type Postcode = new (options: PostcodeOptions) => {
  embed(host: HTMLElement, options: { q: string }): void;
};
function provider() {
  return (window as Window & { kakao?: { Postcode?: Postcode } }).kakao?.Postcode;
}
let pending: Promise<Postcode> | undefined;
async function loadPostcode() {
  const loaded = provider();
  if (loaded) return loaded;
  if (!pending) {
    pending = new Promise<Postcode>((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        reject(Error('주소 검색 연결 실패'));
      };
      const timer = window.setTimeout(fail, 10000);
      script.src = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
      script.onload = () => {
        const sdk = provider();
        if (sdk) {
          clearTimeout(timer);
          resolve(sdk);
        } else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    }).catch((error) => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}

// These colors are read from the same design tokens as the surrounding dialog.
// The provider owns its document, place search behavior and attribution.
function postcodeTheme(host: HTMLElement) {
  const style = getComputedStyle(host);
  const color = (token: string) => style.getPropertyValue(token).trim();
  return {
    bgColor: color('--on-primary'),
    searchBgColor: color('--peach'),
    contentBgColor: color('--on-primary'),
    pageBgColor: color('--on-primary'),
    textColor: color('--ink'),
    queryTextColor: color('--ink'),
    postcodeTextColor: color('--accent-label'),
    emphTextColor: color('--accent-label'),
    outlineColor: color('--line'),
  };
}
export async function renderPostcode(
  host: HTMLElement,
  query: string,
  focus: boolean,
  notify: (payload: object) => void,
) {
  const Widget = await loadPostcode();
  if (!host.isConnected) return;
  let ready = false;
  const show = () => {
    if (!ready && host.isConnected) {
      ready = true;
      notify({ lookupReady: true });
    }
  };
  new Widget({
    width: '100%',
    height: '100%',
    minWidth: 240,
    submitMode: false,
    focusInput: focus,
    theme: postcodeTheme(host),
    onsearch(result) {
      show();
      notify({ lookupQuery: result.q, resultCount: Number(result.count) });
    },
    oncomplete(result) {
      notify({
        address:
          (result.userSelectedType === 'J' ? result.jibunAddress : result.roadAddress) ||
          result.address,
        site: {
          id: result.buildingCode || '',
          name: result.buildingName || '',
          multi: result.apartment === 'Y',
        },
      });
    },
  }).embed(host, { q: query });
  const frame = host.querySelector('iframe');
  if (frame) frame.addEventListener('load', show, { once: true });
  else show();
}
