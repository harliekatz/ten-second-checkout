/**
 * What a page remembers when someone leaves it for the store.
 * Most browsers keep the page whole, so Back returns it as it was. When one doesn't, this puts back their place and which code they took. It stays in this tab for an hour.
 */
import { useEffect, useLayoutEffect, useState } from 'react';
import { readSession, writeSession } from '@/lib/session';

interface Departure {
  at: number;
  path: string;
  scroll: number;
  code: string;
}

const KEY = 'departure';
const HOUR = 3_600_000;
/** Long enough for the typeface to arrive and the lines to stop moving. */
const SETTLE_MS = 600;

export function rememberDeparture(code: string) {
  const departure: Departure = {
    at: Date.now(),
    path: location.pathname,
    scroll: Math.round(scrollY),
    code,
  };
  writeSession(KEY, departure);
}

const readDeparture = () => {
  const saved = readSession<Departure>(KEY);
  return saved && Date.now() - saved.at < HOUR && saved.path === location.pathname ? saved : null;
};

const openedByBack = () =>
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
    ?.type === 'back_forward';

/** Set when the browser had to load this page again to go Back to it. */
let returned: Departure | null = openedByBack() ? readDeparture() : null;

export function useRestorePlace() {
  useLayoutEffect(() => {
    const visit = returned?.path === location.pathname ? returned : null;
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
export function useLastDeparture(): string | null {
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
