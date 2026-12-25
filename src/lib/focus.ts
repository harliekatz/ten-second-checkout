import { motionAllowed } from './motion';

/** Moves the keyboard and screen reader to a section's heading. */
export function focusHeading(id: string) {
  const section = document.getElementById(id);
  // On a store's page, the column with its own headings comes before the title.
  const target =
    section?.querySelector<HTMLElement>('h1') ??
    section?.querySelector<HTMLElement>('h2') ??
    section;
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/** How much of the window the header covers. */
export const headerHeight = () =>
  document.querySelector('.bar')?.getBoundingClientRect().height ?? 0;
/** Room left between the header and what's under it, as in header.css. */
const HEADER_GAP = 24;

/** Brings a part of the page into view, only if it isn't where someone is already looking. */
export function revealIfAway(element: HTMLElement | null, block: ScrollLogicalPosition) {
  if (!element) return;
  const { top } = element.getBoundingClientRect();
  if (top < headerHeight() || top > innerHeight * 0.6) element.scrollIntoView({ block });
}

const GLIDE_MS = 850;
const INTERRUPTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/** Travels to a part of the page at an even pace, which browsers' own smooth scrolling doesn't. Any scroll, press or key stops it. */
export function glideTo(target: HTMLElement) {
  const from = scrollY;
  // Measured again on every frame, because the page can grow on the way.
  const destination = () =>
    Math.min(
      target.getBoundingClientRect().top + scrollY - headerHeight() - HEADER_GAP,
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

/** A link to a part of this page: travels there and takes the keyboard along. */
export function goToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  focusHeading(id);
  if (motionAllowed()) glideTo(section);
  else section.scrollIntoView();
}
