let mapLoading: Promise<void> | null = null;

function loadMapLibrary() {
  return (mapLoading ??= loadAssets());
}

function loadAssets() {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(reject, 12000);
    let remaining = 2;
    for (const asset of [css, script]) {
      asset.onload = () => {
        if (--remaining === 0) {
          clearTimeout(timer);
          resolve();
        }
      };
      asset.onerror = () => {
        clearTimeout(timer);
        reject();
      };
      document.head.append(asset);
    }
  }).catch((error) => {
    css.remove();
    script.remove();
    mapLoading = null;
    throw error;
  });
}

export { loadMapLibrary };
