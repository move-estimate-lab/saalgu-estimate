let detector;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = reject;
    document.head.append(tag);
  });
}
async function loadObjectDetector() {
  if (!detector)
    detector = (async () => {
      if (!window.tf) await loadScript('/assets/tf.js');
      if (!window.cocoSsd) await loadScript('/assets/detect.js');
      await tf.ready();
      return cocoSsd.load({
        base: 'lite_mobilenet_v2',
        modelUrl: '/assets/model/model.json',
      });
    })().catch((e) => {
      detector = null;
      throw e;
    });
  return detector;
}

export { loadObjectDetector };
