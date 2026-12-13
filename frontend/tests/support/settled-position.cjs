// A mounted price is already readable by assistive technology during its
// entrance. Compare layout only after it has stopped moving. Don't scroll
// the element into view or assume that it arrived at the right destination.
async function settledPosition(locator) {
  await locator.evaluate(async (anchor) => {
    const top = () => anchor.getBoundingClientRect().top;
    let last = top();
    const start = performance.now();
    let stationary = start;
    while (performance.now() - start < 2000) {
      await new Promise(requestAnimationFrame);
      if (!anchor.isConnected) throw Error('Anchor was remounted while reading');
      const y = top();
      if (y !== last) stationary = performance.now();
      else if (performance.now() - stationary >= 64) return;
      last = y;
    }
    throw Error('The reading position did not settle');
  });
}
module.exports = { settledPosition };
