import { pinnedHeading } from '../../../shared/ui/pinned-region';
import { panelLayout } from '../panel-layout';
function verificationButton(field) {
  return field.matches('[data-code]')
    ? field.closest('.verify')?.querySelector('[data-act=verify]')
    : null;
}

// A keyboard can shrink the sheet without changing the focused input's size.
function revealDialogField(field) {
  // A selected copy fallback has its own retry button and instructions to keep in view.
  if (field?.matches('#quoteTools :is(#summaryCopy, #shareUrl)') && document.querySelector('#copyHelp')?.textContent) return;
  const dialog = field?.closest('dialog[open]');
  if (!dialog) return;
  const view = window.visualViewport;
  const body = panelLayout.scrollArea(dialog);
  if (!body.contains(field)) return;
  const bounds = body.getBoundingClientRect();
  const pinned = pinnedHeading(field);
  const start = Math.max(bounds.top, view?.offsetTop || 0, pinned?.getBoundingClientRect().bottom ?? 0);
  const limit = Math.min(bounds.bottom, (view?.offsetTop || 0) + (view?.height || innerHeight));
  const rect = field.getBoundingClientRect();
  const group = field.closest('[data-panel-field-group]')?.getBoundingClientRect();
  if (group) {
    // Keep the label with the active control. The compact row carries
    // its own label when the full group no longer fits.
    const row = field.closest('[data-panel-field-row]')?.getBoundingClientRect();
    const space = limit - start;
    const target = group.height <= space ? group : row && row.height <= space ? row : rect;
    body.scrollTop += (target.top + target.bottom - start - limit) / 2;
    return;
  }
  const top = start + 8;
  const bottom = limit - 8;
  const hint = field.dataset.issue && document.getElementById(field.dataset.issue);
  // A required-consent message can sit above its checkbox. Keep the checkbox visible too.
  const end = Math.max(
    rect.bottom,
    (verificationButton(field) || hint || field).getBoundingClientRect().bottom,
  );
  if (rect.top < top) body.scrollTop += rect.top - top;
  else if (end > bottom) body.scrollTop += Math.min(rect.top - top, end - bottom);
}

export { revealDialogField, verificationButton };
