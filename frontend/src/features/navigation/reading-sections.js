function sectionKey(details) {
  if (details.matches('.review-options, .check-later, .contact-conditions')) return details.className;
  const summary = details.querySelector(':scope > summary');
  const control = details.querySelector('[data-field],[data-person],[data-act],[data-key]');
  return [
    details.className,
    summary?.dataset.meeting,
    control?.dataset.field,
    control?.dataset.person,
    control?.dataset.act,
    control?.dataset.key,
    control ? '' : summary?.textContent,
  ].join('|');
}
function openSections() {
  // A temporary answer list must not cover the question after an edit.
  return [...document.querySelectorAll('#app main details[open]:not(.answer-turn > details)')].map(
    sectionKey,
  );
}
function restoreSections(keys) {
  if (!keys) return;
  for (const el of document.querySelectorAll('#app main details:not(.answer-turn > details)')) {
    if (keys.includes(sectionKey(el)) && !el.open) {
      el.open = true;
    }
  }
}
export { openSections, restoreSections };
