/**
 * What a page remembers when its button takes the shopper to the store.
 * Most browsers keep the page whole, so Back returns it as it was. When one doesn't, this puts back their place, what they had open, the cart they gave and which code they took.
 * It stays in this tab for an hour. A cart screenshot isn't kept, only the numbers given for it.
 */
import { useEffect, useLayoutEffect, useState } from 'react';
import { currentDraft, setDraft, type Draft } from '@/cart/draft';
import { track } from '@/lib/events';

interface Departure {
  at: number;
  path: string;
  scroll: number;
  code: string;
  /** The offer whose details were open. */
  details: string | null;
  allCodes: boolean;
  cart?: Omit<Draft, 'picture'>;
}

const KEY = 'simplycodes:departure';
const HOUR = 3_600_000;
/** Long enough for the typeface to arrive and the lines to stop moving. */
const SETTLE_MS = 600;

/** What's unfolded on the store page now. */
export const openSections: Pick<Departure, 'details' | 'allCodes'> = {
  details: null,
  allCodes: false,
};

/** One coupon's details open at a time, and still open after Back. */
export function useOpenDetails() {
  const [open, setOpen] = useState(() => returningVisit()?.details ?? null);
  useEffect(() => {
    openSections.details = open;
    return () => {
      openSections.details = null;
    };
  }, [open]);
  const toggle = (id: string) => {
    if (open !== id) track('details_opened', id);
    setOpen(open === id ? null : id);
  };
  return { open, toggle };
}

export function rememberDeparture(code: string) {
  const draft = currentDraft();
  const departure: Departure = {
    at: Date.now(),
    path: location.pathname,
    scroll: Math.round(scrollY),
    code,
    ...openSections,
    cart: draft
      ? {
          from: draft.from === 'own' ? 'typed' : draft.from,
          store: draft.store,
          totals: draft.totals,
          items: draft.items,
        }
      : undefined,
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(departure));
  } catch {
    // Back still works, from the top.
  }
}

const readDeparture = (): Departure | null => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Departure | null;
    return saved && Date.now() - saved.at < HOUR && saved.path === location.pathname ? saved : null;
  } catch {
    return null;
  }
};

const openedByBack = () =>
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
    ?.type === 'back_forward';

/** Set when the browser had to load this page again to go Back to it. */
let returned: Departure | null = openedByBack() ? readDeparture() : null;
/** What to unfold on the first showing, and nothing after that. */
export const returningVisit = () => (returned?.path === location.pathname ? returned : null);

export function useRestorePlace() {
  // Before the first paint, so the cart panel is there to be scrolled back to.
  useState(() => {
    const visit = returningVisit();
    if (visit?.cart && !currentDraft()) setDraft(visit.cart);
  });
  useLayoutEffect(() => {
    const visit = returningVisit();
    if (!visit) return;
    let untouched = true;
    const listeners = new AbortController();
    for (const name of ['wheel', 'touchmove', 'keydown', 'pointerdown'])
      addEventListener(name, () => (untouched = false), {
        once: true,
        passive: true,
        signal: listeners.signal,
      });
    // The browser puts back its own guess, made before the typeface arrives, so for this moment the page does it alone. It settles again when the lines stop moving, unless the shopper has already scrolled or pressed something.
    history.scrollRestoration = 'manual';
    const settle = () => {
      if (untouched) scrollTo(0, visit.scroll);
    };
    settle();
    const done = setTimeout(() => {
      settle();
      returned = null;
      history.scrollRestoration = 'auto';
    }, SETTLE_MS);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        void document.fonts.ready.then(() => requestAnimationFrame(settle));
      }),
    );
    return () => {
      untouched = false;
      listeners.abort();
      clearTimeout(done);
      history.scrollRestoration = 'auto';
    };
  }, []);
}

/** The code they last left with, once they're back. */
export function useLastCopied(): string | null {
  const [code, setCode] = useState(() => readDeparture()?.code ?? null);
  useEffect(() => {
    const look = () => {
      if (!document.hidden) setCode(readDeparture()?.code ?? null);
    };
    addEventListener('pageshow', look);
    document.addEventListener('visibilitychange', look);
    return () => {
      removeEventListener('pageshow', look);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return code;
}
