import { scrollArea } from './scroll-area';
// The native dialog owns focus, Escape and the top layer throughout dismissal.
// Only release its DOM after the exit, including when history drives the close.
/**
 * @type {{readonly dismissing: boolean,
 *   show(dialog: HTMLDialogElement): void,
 *   leave(dialog: HTMLDialogElement, done: () => void): void,
 *   change(dialog: HTMLDialogElement, next: string, options?: {force?: boolean, resize?: boolean}): void,
 *   finish(dialog: HTMLDialogElement): void}}
 */
let panelTransition;
export { panelTransition };
export function observePanelTransitions() {
  panelTransition = (() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const running = new WeakMap();
    const closing = new Set();
    const active = new Set();
    const enabled = (dialog) => !reduced.matches && !document.hidden && !!dialog.animate;
    function clear(dialog) {
      const state = running.get(dialog);
      if (!state) return;
      running.delete(dialog);
      active.delete(dialog);
      for (const animation of state.animations) animation.cancel();
      delete dialog.dataset.transition;
    }
    function play(dialog, phase, animations, done) {
      const state = {
        animations,
        done,
      };
      running.set(dialog, state);
      active.add(dialog);
      dialog.dataset.transition = phase;
      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        if (running.get(dialog) !== state) return;
        clear(dialog);
        done?.();
      });
    }
    function finish(dialog) {
      const state = running.get(dialog);
      clear(dialog);
      state?.done?.();
    }
    function edge(dialog) {
      // A finger aimed at a visible choice must still land on that choice
      // once the sheet settles. Travel stays inside a 44px touch target.
      return dialog.matches('.confirm-change') ? 'scale(.97)' : 'translateY(6px)';
    }
    function show(dialog) {
      if (dialog.open) return;
      clear(dialog);
      dialog.showModal();
      if (!enabled(dialog)) return;
      play(dialog, 'enter', [
        dialog.animate(
          [
            {
              opacity: 0,
              transform: edge(dialog),
            },
            {
              opacity: 1,
              transform: 'none',
            },
          ],
          {
            duration: 210,
            easing: 'cubic-bezier(.18,.82,.22,1)',
            fill: 'both',
          },
        ),
      ]);
    }
    function leave(dialog, done) {
      if (closing.has(dialog)) return;
      if (!dialog.open || !enabled(dialog)) {
        clear(dialog);
        return done();
      }
      const { opacity, transform } = getComputedStyle(dialog);
      clear(dialog);
      closing.add(dialog);
      const animation = dialog.animate(
        [
          {
            opacity,
            transform,
          },
          {
            opacity: 0,
            transform: edge(dialog),
          },
        ],
        {
          duration: 150,
          easing: 'cubic-bezier(.4,0,.8,.6)',
          fill: 'both',
        },
      );
      play(dialog, 'exit', [animation], () => {
        // Include the synchronous handoff. The next screen can use the
        // sheet exit as its movement rather than start a second scroll.
        try {
          done();
        } finally {
          closing.delete(dialog);
        }
      });
    }

    // Switching content inside the same sheet keeps the backdrop in place.
    // Never replay entrance motion on quantity, validation or calendar updates.
    function change(dialog, next, { force = false, resize = true } = {}) {
      if (!dialog.open || !enabled(dialog) || closing.has(dialog)) return;
      const previous = dialog.dataset.page || dialog.dataset.sheet;
      if (!force && previous === next) return;
      const height = dialog.getBoundingClientRect().height;
      clear(dialog);
      requestAnimationFrame(() => {
        if (
          !dialog.open ||
          !enabled(dialog) ||
          running.has(dialog) ||
          (dialog.dataset.page || dialog.dataset.sheet) !== next
        )
          return;
        const body = scrollArea(dialog);
        const top = body.scrollTop;
        const end = dialog.offsetHeight;
        const timing = {
          duration: 170,
          easing: 'cubic-bezier(.2,.75,.25,1)',
        };
        const animations = [
          body.animate(
            [
              {
                opacity: 0.45,
              },
              {
                opacity: 1,
              },
            ],
            timing,
          ),
        ];
        if (resize && Math.abs(height - end) > 2)
          animations.push(
            dialog.animate(
              [
                {
                  height: height + 'px',
                },
                {
                  height: end + 'px',
                },
              ],
              timing,
            ),
          );
        play(dialog, 'change', animations, () => {
          if (body.isConnected) body.scrollTop = top;
        });
      });
    }
    for (const type of ['pointerdown', 'touchmove', 'wheel', 'keydown', 'submit', 'click', 'cancel']) {
      document.addEventListener(
        type,
        (event) => {
          const dialog = event.target.closest?.('dialog[open]');
          if (!dialog) return;
          if (closing.has(dialog)) {
            event.preventDefault();
            event.stopImmediatePropagation();
          } else if (
            dialog.dataset.transition === 'change' &&
            ['touchmove', 'wheel', 'keydown', 'click'].includes(type)
          )
            finish(dialog);
        },
        true,
      );
    }
    const settle = () => {
      for (const dialog of [...active]) finish(dialog);
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) settle();
    });
    reduced.addEventListener('change', settle);
    return {
      get dismissing() {
        return closing.size > 0;
      },
      show,
      leave,
      change,
      finish,
    };
  })();
}
