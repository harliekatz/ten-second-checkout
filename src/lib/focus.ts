import { motionAllowed } from './motion';

/** Moves the keyboard and screen reader to a section's heading. */
export function focusHeading(id: string) {
  const section = document.getElementById(id);
  const target = section?.querySelector<HTMLElement>('h1, h2') ?? section;
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/** Shows another code on the same store page, with the keyboard on its button. */
export function goToOffer(id: string) {
  const offer = document.getElementById(`offer-${id}`);
  offer?.scrollIntoView({ block: 'center', behavior: motionAllowed() ? 'smooth' : 'auto' });
  offer?.querySelector<HTMLElement>('.act')?.focus({ preventScroll: true });
}

const GLIDE_MS = 850;
const INTERRUPTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/** Travels to a part of the page at an even pace, which browsers' own smooth scrolling doesn't. Any scroll, press or key stops it. */
export function glideTo(target: HTMLElement) {
  const from = scrollY;
  // Measured again on every frame, because the page can grow on the way.
  const destination = () =>
    Math.min(
      target.getBoundingClientRect().top + scrollY,
      document.documentElement.scrollHeight - innerHeight,
    );
  let last = 0;
  let elapsed = 0;
  let stopped = false;
  const stop = () => {
    stopped = true;
    for (const name of INTERRUPTIONS) removeEventListener(name, stop);
  };
  for (const name of INTERRUPTIONS) addEventListener(name, stop, { passive: true });
  const step = (now: number) => {
    if (stopped) return;
    // A slow frame makes it take longer, never skip.
    elapsed += last ? Math.min(now - last, 34) : 0;
    last = now;
    const t = Math.min(elapsed / GLIDE_MS, 1);
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo({ top: from + (destination() - from) * eased, behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step);
    else stop();
  };
  requestAnimationFrame(step);
}
