// Count a control only if both the label AND the centre of its hit area
// are on screen. A fixed action covering a lower row is a genuine obstacle.
function visibleScreen() {
  const shown = (el, x, y) => {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    // An entering dialog can already receive pointer events at opacity 0.
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    let at = document.elementFromPoint(x, y);
    const tree = el.getRootNode();
    if (tree instanceof ShadowRoot && at === tree.host) at = tree.elementFromPoint(x, y);
    return !!at && (el.contains(at) || at === el || (at.tagName === 'LABEL' && at.control === el));
  };
  const hasText = [];
  const roots = [
    document.body,
    ...Array.from(document.querySelectorAll('*'), (e) => e.shadowRoot).filter(Boolean),
  ];
  const range = new Range();
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      const el = node.parentElement;
      if (!node.textContent.trim() || !el || ['SCRIPT', 'STYLE', 'SVG'].includes(el.tagName)) continue;
      range.selectNodeContents(node);
      if (
        [...range.getClientRects()].some(
          (r) => r.width > 1 && r.height > 2 && shown(el, r.x + r.width / 2, r.y + r.height / 2),
        )
      )
        hasText.push(node);
    }
  }
  const controls = [];
  for (const root of roots)
    for (const el of root.querySelectorAll('button, input, textarea, label, a[href], summary')) {
      if (el.matches(':disabled,[aria-disabled=true],input[type=hidden]') || el.closest('[inert]')) continue;
      const r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      if (r.width < 12 || r.height < 12 || r.x < -1 || r.right > innerWidth + 1 || !shown(el, x, y)) continue;
      const field = el.matches('input:not([type=radio],[type=checkbox]),textarea');
      const text = field
        ? el.value || el.placeholder || ''
        : hasText
            .filter((n) => el.contains(n))
            .map((n) => n.textContent.trim())
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
      if (!text) continue;
      controls.push({ text, x: Math.round(x), y: Math.round(y), field });
    }
  return {
    text: hasText
      .map((n) => n.textContent.trim())
      .join(' ')
      .replace(/\s+/g, ' '),
    controls,
    scroll: Math.round(scrollY),
    clipped: document.documentElement.scrollWidth > innerWidth,
  };
}

module.exports = { visibleScreen };
