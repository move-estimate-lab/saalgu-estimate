const {continueCarryDetails} = require('./carry-steps.cjs');
const {openManualFloor} = require('./manual-floor.cjs');
// Exercise the estimate's map lifecycle offline. The Leaflet double only supplies its public calls.
const pw = require(process.env.PW || 'playwright'),
  assert = require('assert/strict');
(async () => {
  let b = await pw[process.env.WK ? 'webkit' : 'chromium'].launch({
    executablePath: process.env.WK || process.env.CHROME,
  });
  try {
    const p = await b.newPage({
        viewport: { width: 320, height: 480 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      }),
      u = process.env.ORIGIN;
    let fail = true,
      calls = 0, coordinateCalls = 0, missingDestination = true;
    p.setDefaultTimeout(6000);
    const errors = [];
    const tileOrigin = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/*', async (r) => {
      let url = new URL(r.request().url());
      if (url.origin === u) return r.continue();
      if (url.hostname === 'tile.openstreetmap.org') {
        tileOrigin.push(await r.request().headerValue('referer'));
        return r.fulfill({ status: 204 });
      }
      if (url.hostname === 'cdn.jsdelivr.net') {
        if (fail) return r.abort();
        return url.pathname.endsWith('.css')
          ? r.fulfill({ contentType: 'text/css', body: '.visible-map{background:#eee}' })
          : r.fulfill({
              contentType: 'text/javascript',
              body: `
const layer=()=>({addTo(){return this},bindTooltip(){return this},getBounds(){return []}});
window.L={map(box){box.textContent='모의 지도 영역 · 실제 지도 미연결';return {remove(){},fitBounds(){}}},control:{attribution:layer},tileLayer(template,options){
  const img = new Image();
  if (options.referrerPolicy) img.referrerPolicy = options.referrerPolicy;
  img.src = template.replace('{z}', '0').replace('{x}', '0').replace('{y}', '0');
  return layer();
},geoJSON:layer,circleMarker:layer};`,
            });
      }
      const headers = { 'Access-Control-Allow-Origin': '*' };
      if (url.hostname === 'nominatim.openstreetmap.org') {
        coordinateCalls++;
        const destination = url.searchParams.get('q').includes('송파구');
        return r.fulfill({ headers, json: destination && missingDestination ? [] :
          [destination ? { lat: 37.51, lon: 127.13 } : { lat: 37.5, lon: 127.1 }] });
      }
      if (url.hostname === 'router.project-osrm.org') {
        calls++;
        return r.fulfill({ headers, json: { code: 'Ok', routes: [{ distance: 47000, geometry: {} }] } });
      }
      return r.abort();
    });
    let l = (q) => p.locator(q + ':visible').first(),
      t = (q) => l(q).tap(),
      a = (v) => t('[data-act=' + v + ']'),
      v = (x) => t('[data-value="' + x + '"]'),
      f = (q, x) => l(q).fill(x);
    await p.goto(u + '/?check=map-preview');
    await v('11~20평');
    await v('포장이사');
    await a('deferDate');
    for (let i = 0; i < 2; i++) {
      await a('manualAddress');
      await f('#manual', i ? '서울 송파구 가상로 12' : '서울 강남구 가상로 34');
      await a('useManual');
      await openManualFloor(p);
      await f('#floorValue', i ? '3' : '5');
      await a('showCarry');
      await a('stairsOnly');
      await continueCarryDetails(p);
    }
    await t('.route-panel>summary');
    const button = l('[data-act=map]');
    await button.scrollIntoViewIfNeeded();
    const bottomLink = p.getByRole('button', {name: '카카오맵에서 길찾기'});
    assert.equal(coordinateCalls, 0);
    await bottomLink.tap();
    const fallback = p.getByRole('link', {name:'카카오맵에서 도착지 검색'});
    await fallback.waitFor();
    assert.equal(decodeURIComponent(new URL(await fallback.getAttribute('href')).pathname), '/link/search/서울 송파구 가상로 12');
    missingDestination = false;
    const before = await bottomLink.boundingBox();
    await button.tap();
    await p.getByText(/경로를 찾지 못했어요/).waitFor();
    assert(await button.evaluate((el) => el === document.activeElement));
    assert(Math.abs((await bottomLink.boundingBox()).y - before.y) < 1);
    fail = false;
    const tileResponse = p.waitForResponse(response => new URL(response.url()).hostname === 'tile.openstreetmap.org');
    await button.tap();
    await tileResponse;
    await l('.visible-map').waitFor();
    assert.equal(calls, 1);
    assert.deepEqual(tileOrigin, [new URL(u).origin + '/']);
    assert.match(await l('#routeDistance').innerText(), /47km/);
    assert(await l('#mapStatus').evaluate((el) => el === document.activeElement));
    await t('.review-breakdown');
    await t('#quoteTools [data-tool=distance]');
    await f('#kmForm input', '12.3');
    await t('#kmForm button');
    await button.waitFor();
    assert.equal(await p.locator('.visible-map').count(), 0);
    assert.equal(await p.locator('#mapStatus').textContent(), '');
    assert.match(await l('#routeDistance').innerText(), /12.3km/);
    const target = 'https://map.kakao.com/link/by/car/';
    await p.route(target + '**', r => r.fulfill({ contentType: 'text/html', body: '<title>지도 연결 검사</title>' }));
    await bottomLink.tap();
    await p.waitForURL(target + '**');
    const stops = new URL(p.url()).pathname.split('/').slice(-2).map(decodeURIComponent);
    assert.deepEqual(stops, ['서울 강남구 가상로 34,37.5,127.1', '서울 송파구 가상로 12,37.51,127.13']);
    assert.deepEqual(errors, []);
    console.log('map retry and manual distance replacement PASS');
  } finally {
    await b.close();
  }
})();
