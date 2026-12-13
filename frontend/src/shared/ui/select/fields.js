import { mountSelect } from '../../select/mount';
function installSelectFields({ open, presentation, onFieldsChanged }) {
  const mounts = new WeakMap();
  function fieldName(select) {
    if (select.getAttribute('aria-label')) return select.getAttribute('aria-label');
    const label = select.labels?.[0];
    if (!label) return '항목 선택';
    const text = [...label.childNodes].filter(
      (node) =>
        node.nodeType === Node.TEXT_NODE ||
        (node.nodeType === Node.ELEMENT_NODE && !node.matches('saalgu-select,select,button,input')),
    );
    return (
      text
        .map((node) => node.textContent.trim())
        .filter(Boolean)
        .join(' ') || '항목 선택'
    );
  }
  function fieldModel(select) {
    const view = presentation(select);
    const value = view?.value ?? select.selectedOptions[0]?.text ?? '선택';
    return {
      variant: select.hasAttribute('data-cargo-family') ? 'add' : view?.title ? 'item' : 'field',
      title: view?.title,
      value,
      label: fieldName(select) + ', ' + value,
      empty: view?.empty ?? !select.value,
      invalid: select.getAttribute('aria-invalid') || 'false',
      disabled: select.disabled,
    };
  }
  function sync(select) {
    mounts.get(select)?.render(fieldModel(select));
  }
  function enhance(select) {
    if (!select.isConnected || select.multiple || select.size > 1 || mounts.has(select)) return;
    const retained = select.parentElement?.matches('saalgu-select');
    const host = retained ? select.parentElement : document.createElement('saalgu-select');
    const root =
      host.shadowRoot ||
      host.attachShadow({
        mode: 'open',
      });
    const mounted = mountSelect(root, () => open(select), fieldModel(select));
    const face = mounted.button;
    const listeners = new AbortController();
    const { signal } = listeners;
    mounts.set(select, {
      ...mounted,
      dispose() {
        listeners.abort();
        mounted.dispose();
      },
    });
    face.addEventListener('focus', () => {
      const hints = (select.getAttribute('aria-describedby') || '').split(/\s+/)
        .map(id => select.ownerDocument.getElementById(id)?.textContent.trim())
        .filter(Boolean);
      if (hints.length) face.setAttribute('aria-description', hints.join(' '));
      else face.removeAttribute('aria-description');
    }, { signal });
    if (!retained) {
      select.before(host);
      host.append(select);
    }
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    // Native label activation and programmatic focus still reach the same field.
    select.addEventListener('click', (e) => {
      e.preventDefault();
      open(select);
    }, { signal });
    select.addEventListener('focus', () => face.focus({ preventScroll: true }), { signal });
    sync(select);
  }
  function scan(node) {
    if (!(node instanceof Element)) return;
    if (node.matches('select')) enhance(node);
    else node.querySelectorAll('select').forEach(enhance);
  }
  scan(document.body);
  new MutationObserver((records) => {
    const changed = new Set();
    for (const record of records) {
      if (record.type === 'childList') {
        record.addedNodes.forEach(scan);
        for (const removed of record.removedNodes) {
          if (!(removed instanceof Element) || removed.isConnected) continue;
          const selects = removed.matches('select') ? [removed] : removed.querySelectorAll('select');
          for (const field of selects) {
            mounts.get(field)?.dispose();
            mounts.delete(field);
          }
        }
      }
      const select = record.target.parentElement?.closest('select') || record.target.closest?.('select');
      if (select) changed.add(select);
    }
    changed.forEach(sync);
    onFieldsChanged();
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['disabled', 'selected', 'aria-invalid'],
  });
  for (const type of ['input', 'change', 'focusin'])
    document.addEventListener(
      type,
      (e) => {
        if (e.target.matches?.('select')) sync(e.target);
      },
      true,
    );
  document.addEventListener(
    'reset',
    (e) => queueMicrotask(() => e.target.querySelectorAll('select').forEach(sync)),
    true,
  );
  return {
    fieldName,
    sync,
    trigger: (select) => mounts.get(select)?.button,
  };
}
export { installSelectFields };
