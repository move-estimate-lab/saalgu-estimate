// Only translate codes confirmed on the public calculator. A room count is
// a hint, not a confirmed floor area or an accepted quote.
function readHomeEstimate(search) {
  const params = new URLSearchParams(search);
  const type = params.get('moveType') === 'full' ? '포장이사' : '';
  const area = params.get('moveArea') === '11to20' ? '11~20평' : '';
  return type || area
    ? {
        type,
        area,
      }
    : null;
}
export { readHomeEstimate };
