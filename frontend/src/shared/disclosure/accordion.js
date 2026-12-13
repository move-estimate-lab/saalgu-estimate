import { scrollArea } from '../panels/scroll-area';
// Each disclosure remembers its own position inside the scrollable body.
// Manual navigation invalidates automatic returns in that body only.
/** @type {ReturnType<typeof initializeDisclosureAccordion>} */
let accordion;
export { accordion };
export function initializeDisclosureAccordion({ cancelReveal, visibleBounds, prefersReducedMotion }) {
  const controller = (() => {
    const positions = new WeakMap();
    const revisions = new WeakMap();
    let frame,
      motion,
      holding = false;
    let touch;
    function stop() {
      cancelAnimationFrame(frame);
      if (!motion) return;
      motion.animation.cancel();
      if (motion.sibling) {
        motion.sibling.animation.cancel();
        motion.sibling.section.removeAttribute('data-fold-motion');
      }
      motion.content?.removeAttribute('data-fold-exit');
      motion.group.removeAttribute('data-fold-motion');
      motion = null;
    }
    function interrupt(event) {
      // Don't move a control out from under a finger between press and click.
      holding = event.type === 'pointerdown';
      touch =
        holding && event.pointerType === 'touch'
          ? {
              x: event.clientX,
              y: event.clientY,
            }
          : null;
      if (!holding) stop();
      const body = scrollBody(event.target);
      const manual =
        event.type === 'wheel' ||
        event.type === 'touchmove' ||
        (event.type === 'keydown' &&
          ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) ||
        (event.type === 'pointerdown' &&
          event.target === body &&
          event.clientX >= body.getBoundingClientRect().left + body.clientWidth);
      if (manual) revisions.set(body, (revisions.get(body) || 0) + 1);
    }
    for (const type of ['pointerdown', 'touchmove', 'wheel', 'keydown']) {
      document.addEventListener(type, interrupt, {
        capture: true,
        passive: true,
      });
    }
    for (const type of ['pointerup', 'pointercancel']) {
      document.addEventListener(
        type,
        () => {
          holding = false;
        },
        true,
      );
    }
    window.addEventListener('blur', () => {
      holding = false;
      stop();
    });

    // A second tap can land on a newly revealed control as the original
    // heading moves away. Only follow the heading within the same touch spot
    // while it is still opening. Other controls remain immediately usable.
    window.addEventListener(
      'click',
      (event) => {
        if (!event.isTrusted || !touch || !motion?.origin || !motion.group.contains(event.target))
          return;
        const { trigger, origin } = motion;
        if (trigger.contains(event.target) || Math.hypot(touch.x - origin.x, touch.y - origin.y) > 12)
          return;
        event.preventDefault();
        event.stopImmediatePropagation();
        touch = null;
        trigger.click();
      },
      true,
    );
    function scrollBody(element) {
      const dialog = element.closest?.('dialog[open]');
      return dialog ? scrollArea(dialog) : document.scrollingElement;
    }
    function readingBounds(body) {
      if (body !== document.scrollingElement) return body.getBoundingClientRect();
      const { top, bottom } = visibleBounds();
      return {
        top,
        bottom,
        height: bottom - top,
      };
    }

    // Show the whole answer when it fits. Otherwise use the available reading
    // area from the heading down, including for text-only explanations.
    function revealTarget(body, trigger, section) {
      const bounds = readingBounds(body);
      const anchor = trigger.getBoundingClientRect();
      const end = section.getBoundingClientRect().bottom;
      const gap = body === document.scrollingElement ? 0 : 8;
      const toHeading = anchor.top - bounds.top - gap;
      // In a form taller than the viewport, keep a visible first field steady.
      // Text and lists use the full reading area, even without a focusable item.
      const available = bounds.height - 2 * gap;
      const firstField =
        end - anchor.top > available &&
        [...section.querySelectorAll('input,select,textarea')].find(
          (el) => !trigger.contains(el) && el.getClientRects().length,
        );
      const target = firstField ? firstField.getBoundingClientRect().bottom : end;
      const toEnd = target - bounds.bottom + gap;
      return body.scrollTop + Math.min(toHeading, Math.max(0, toEnd));
    }
    function returnTarget(body, trigger, before, saved) {
      const bounds = readingBounds(body);
      const rect = trigger.getBoundingClientRect();
      const offset = saved?.offset ?? before.offset;
      // The page reading bounds include breathing room. Do not turn that
      // margin into a second scroll when returning to a still-visible heading.
      const visible =
        body === document.scrollingElement
          ? visibleBounds({
              padded: false,
            })
          : bounds;
      const desired = Math.max(
        visible.top - bounds.top,
        Math.min(offset, visible.bottom - bounds.top - rect.height),
      );
      return body.scrollTop + rect.top - bounds.top - desired;
    }

    // Measure the fully toggled state once, then move the clipping edge and
    // the reading position on the same curve. A closed native disclosure keeps
    // its content painted only during the exit, so no empty spacer flashes.
    function transition(body, group, trigger, before, destination, opening, content, animate = true) {
      const target = Math.max(0, Math.min(destination, body.scrollHeight - body.clientHeight));
      const endHeight = group.getBoundingClientRect().height;
      const distant = !opening && before.offset < -before.triggerHeight;
      if (
        !animate ||
        prefersReducedMotion() ||
        !group.animate ||
        distant ||
        (!opening && group.matches('details') && !CSS.supports('selector(::details-content)'))
      ) {
        body.scrollTop = target;
        return;
      }
      // Only animate the part that can enter the viewport. A long address
      // form should not race through the first screen in a single frame.
      const visibleHeight =
        Math.max(before.scroll, target) -
        Math.min(before.scroll, target) +
        body.clientHeight +
        Math.max(0, -before.offset);
      // A summary/detail swap also changes the height of adjacent siblings.
      const swaps = !content || group.querySelector(':scope > details[data-replaces-summary]');
      const from = swaps ? before.height : Math.min(before.height, visibleHeight);
      const to = swaps ? endHeight : Math.min(endHeight, visibleHeight);
      const duration = opening ? 240 : 210;
      if (content?.hidden && !opening) content.setAttribute('data-fold-exit', '');
      group.setAttribute('data-fold-motion', opening ? 'opening' : 'closing');
      const animation = group.animate(
        [
          {
            height: from + 'px',
          },
          {
            height: to + 'px',
          },
        ],
        {
          duration,
          fill: 'both',
        },
      );
      animation.pause();
      animation.currentTime = 0;
      // A named native group closes its previous item synchronously. Animate
      // that edge on the same clock so the new heading does not jump upwards.
      let sibling;
      if (before.sibling && !before.sibling.section.open) {
        const { section, height } = before.sibling;
        const end = section.getBoundingClientRect().height;
        section.dataset.foldMotion = 'closing';
        const closing = section.animate(
          [
            {
              height: height + 'px',
            },
            {
              height: end + 'px',
            },
          ],
          {
            duration,
            fill: 'both',
          },
        );
        closing.pause();
        closing.currentTime = 0;
        sibling = {
          section,
          animation: closing,
        };
      }
      motion = {
        group,
        content,
        animation,
        sibling,
        trigger,
        origin: opening ? before.touch : null,
      };
      body.scrollTop = before.scroll;
      let elapsed = 0,
        previous = performance.now();
      function step(now) {
        if (!group.isConnected || (body !== document.scrollingElement && !body.closest('dialog[open]')))
          return stop();
        if (!holding) elapsed += Math.max(0, now - previous);
        previous = now;
        const t = Math.min(1, elapsed / duration);
        const progress = t * t * (3 - 2 * t);
        animation.currentTime = duration * progress;
        if (sibling) sibling.animation.currentTime = duration * progress;
        body.scrollTop = before.scroll + (target - before.scroll) * progress;
        if (progress < 1) frame = requestAnimationFrame(step);
        else {
          stop();
          body.scrollTop = target;
        }
      }
      frame = requestAnimationFrame(step);
    }

    // Measure, change state and set the first animation frame in one task.
    // Waiting for a later frame can briefly expose the fully expanded layout.
    function set(
      trigger,
      section,
      opening,
      {
        group = section.hasAttribute('data-replaces-summary') ? section.parentElement : section,
        returnToHeading = false,
        scroll = section.dataset.scroll !== 'manual',
        animate = section.dataset.motion !== 'none',
      } = {},
    ) {
      const body = scrollBody(trigger);
      if (body === document.scrollingElement) cancelReveal();
      const before = {
        touch,
        triggerHeight: trigger.getBoundingClientRect().height,
        offset: trigger.getBoundingClientRect().top - readingBounds(body).top,
        scroll: body.scrollTop,
        height: group.getBoundingClientRect().height,
        revision: revisions.get(body),
      };
      if (opening && section.matches('details[name]') && section.name) {
        const sibling = [...document.querySelectorAll('details[name][open]')].find(
          (el) => el !== section && el.name === section.name,
        );
        if (sibling)
          before.sibling = {
            section: sibling,
            height: sibling.getBoundingClientRect().height,
          };
      }
      const reversing = motion?.group === group;
      stop();
      const saved = positions.get(section);
      if (opening && (!reversing || !saved))
        positions.set(section, {
          offset: before.offset,
          revision: before.revision,
        });
      setExpanded(section, trigger, opening);
      const origin = returnToHeading || saved?.revision === before.revision ? saved : null;
      const destination = !scroll
        ? before.scroll
        : opening
          ? revealTarget(body, trigger, section)
          : returnTarget(body, trigger, before, origin);
      transition(body, group, trigger, before, destination, opening, section, animate);
    }
    document.addEventListener('click', (event) => {
      const summary = event.target.closest('details > summary');
      if (!summary || event.defaultPrevented || summary.closest('[data-accordion=overlay]')) return;
      if (event.target.closest('button,a,input,select,textarea,label')) return;
      event.preventDefault();
      const section = summary.parentElement;
      set(summary, section, !section.open);
    });

    // A conditional answer can replace the contents of a still-mounted group.
    // Measure both layouts before painting and keep the next control in view.
    function resize(
      group,
      render,
      {
        target = undefined,
        trigger = group,
        opening = undefined,
        scroll = group.dataset.scroll !== 'manual',
        animate = group.dataset.motion !== 'none',
        preservePosition = false,
      } = {},
    ) {
      const body = scrollBody(group);
      const before = {
        height: group.getBoundingClientRect().height,
        target: target?.(),
        scroll: body.scrollTop,
        offset: trigger.getBoundingClientRect().top - readingBounds(body).top,
        triggerHeight: trigger.offsetHeight,
        revision: revisions.get(body),
      };
      stop();
      if (body === document.scrollingElement) cancelReveal();
      if (opening)
        positions.set(group, {
          offset: before.offset,
          revision: before.revision,
        });
      render();
      if (!group.isConnected) return;
      // Removing choices must not pull the question under the user's finger
      // when the shorter page would otherwise clamp the current scroll offset.
      if (preservePosition && body === document.scrollingElement) {
        const main = group.closest('main');
        main.style.removeProperty('min-height');
        const missing = before.scroll + body.clientHeight - body.scrollHeight;
        if (missing > 0) main.style.minHeight = main.offsetHeight + missing + 'px';
        body.scrollTop = before.scroll;
      }
      const anchor = target?.() || group;
      if (
        animate &&
        !prefersReducedMotion() &&
        anchor !== group &&
        anchor.animate &&
        anchor !== before.target
      )
        anchor.animate(
          [
            {
              opacity: 0.45,
            },
            {
              opacity: 1,
            },
          ],
          {
            duration: 160,
            easing: 'ease-out',
          },
        );
      const saved = positions.get(group);
      const destination = !scroll
        ? before.scroll
        : opening === false && trigger.isConnected
          ? returnTarget(body, trigger, before, saved?.revision === before.revision ? saved : null)
          : revealTarget(body, anchor, anchor);
      transition(
        body,
        group,
        anchor,
        before,
        destination,
        opening ?? group.offsetHeight >= before.height,
        null,
        animate,
      );
    }

    function setExpanded(section, trigger, open) {
      if (section.matches('details')) {
        section.open = open;
        return;
      }
      section.hidden = !open;
      if (!trigger) return;
      trigger.setAttribute('aria-expanded', String(open));
      const label = open ? trigger.dataset.expandedLabel : trigger.dataset.collapsedLabel;
      if (label) trigger.textContent = label;
    }

    // Do not identify a disclosure by its text. A nested editor may change the
    // price, address or question before the parent view is restored.
    function sections(body) {
      const counts = new Map();
      return [...body.querySelectorAll('details,[data-disclosure-key]')].map((el) => {
        const key = el.dataset.disclosureKey || [el.tagName, el.id, el.className].join('|');
        const index = counts.get(key) || 0;
        counts.set(key, index + 1);
        return [key + '#' + index, el];
      });
    }
    function capture(dialog, anchor) {
      const body = scrollArea(dialog);
      const entries = new Map();
      for (const [key, el] of sections(body)) {
        const saved = positions.get(el);
        entries.set(key, {
          open: el.matches('details') ? el.open : !el.hidden,
          offset: saved?.revision === revisions.get(body) ? saved?.offset : undefined,
        });
      }
      const anchorOffset =
        anchor && body.contains(anchor)
          ? anchor.getBoundingClientRect().top - body.getBoundingClientRect().top
          : undefined;
      return {
        top: body.scrollTop,
        entries,
        anchorOffset,
      };
    }
    function resume(dialog, view, anchor) {
      const body = scrollArea(dialog);
      for (const [key, el] of sections(body)) {
        const state = view.entries.get(key);
        if (!state) continue;
        const trigger = el.id && !el.matches('details')
          ? body.querySelector('[aria-controls~="' + CSS.escape(el.id) + '"]')
          : null;
        setExpanded(el, trigger, state.open);
        if (state.open && state.offset !== undefined)
          positions.set(el, {
            offset: state.offset,
            revision: revisions.get(body),
          });
      }
      body.scrollTop = view.top;
      // Updated prices can add lines above the action that opened the editor.
      if (anchor && body.contains(anchor) && view.anchorOffset !== undefined) {
        const rect = anchor.getBoundingClientRect();
        const offset = Math.max(0, Math.min(view.anchorOffset, body.clientHeight - rect.height));
        body.scrollTop += rect.top - body.getBoundingClientRect().top - offset;
      }
    }
    return {
      set,
      resize,
      capture,
      resume,
    };
  })();
  accordion = controller;
  return controller;
}
