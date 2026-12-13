let committed;
let d;
// The active estimate may point at the committed draft, an edit copy or a submitted receipt.
const estimateDraft = {
  replace(data = {}) {
    committed = data;
    d = committed;
  },
  activate(data = committed) {
    d = data;
  },
  commit() {
    committed = d;
  },
};
export { committed, d, estimateDraft };
