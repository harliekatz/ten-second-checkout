import { flushSync } from 'react-dom';
import { reviewStates } from './reviewStates';

/** Lets the styles switch animation off for ?motion=off, as they already do for the device's own setting. */
export function setUpMotion(root = document.documentElement) {
  root.dataset.motion = reviewStates.motionOff() ? 'off' : 'on';
}

export const motionAllowed = () =>
  document.documentElement.dataset.motion !== 'off' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;

const REORDER: KeyframeAnimationOptions = {
  duration: 320,
  easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
};

/**
 * Makes a change, then moves everything marked data-move from where it was to where it is now. Anything new fades in.
 * Done by hand because the browser's own view transitions ignore presses until they finish.
 */
export function animateChange(change: () => void) {
  if (!motionAllowed()) {
    change();
    return;
  }
  const positions = () =>
    new Map(
      [...document.querySelectorAll<HTMLElement>('[data-move]')].map((element) => [
        element.dataset.move!,
        { element, box: element.getBoundingClientRect() },
      ]),
    );
  const before = positions();
  flushSync(change);
  for (const [key, { element, box }] of positions()) {
    const from = before.get(key)?.box;
    if (!from) {
      element.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        REORDER,
      );
      continue;
    }
    const x = from.left - box.left;
    const y = from.top - box.top;
    if (Math.abs(x) + Math.abs(y) > 2)
      element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], REORDER);
  }
}
