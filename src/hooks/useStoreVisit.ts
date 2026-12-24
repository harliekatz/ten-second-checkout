/**
 * One visit to a store page: which code they took, whether it's really on the clipboard, and what they chose to say about it.
 * The page never asks on its own. It leaves one line under the coupon, "Tried it? Tell us how it went", and only for someone who copied the code, opened the store from here and came back. They can also say what happened from the coupon's details.
 * The visit lasts as long as the tab, for an hour at most. A new visit starts clean, apart from the codes this shopper said were turned down.
 */
import { useEffect, useReducer, useRef } from 'react';
import { copyNow } from '@/lib/clipboard';
import { track } from '@/lib/events';
import type { CopyState, Takeable } from './useCopyCode';

/** saved: the total went down. refused: the store didn't take the code. same: it took it and nothing changed. up: it took it and they'd pay more. Each needs a different next step. */
export type Outcome = 'saved' | 'refused' | 'same' | 'up';

export interface VisitState {
  held: Takeable | null;
  copy: CopyState;
  /** They opened this store's cart with the code in hand. */
  opened: boolean;
  /** When they left this page with the code in hand. */
  leftAt: number | null;
  /** They opened the store from here, were away long enough to try the code, and they're back. */
  back: boolean;
  /** The answers are showing. */
  asking: boolean;
  outcome: Outcome | null;
  /** Ids of codes they said the store refused. */
  refused: string[];
}

export type VisitAction =
  | { type: 'copied'; offer: Takeable; copy: 'copied' | 'blocked' }
  | { type: 'opened'; at: number }
  | { type: 'left'; at: number }
  | { type: 'back'; at: number }
  | { type: 'ask' }
  | { type: 'not-yet' }
  | { type: 'answered'; outcome: Outcome };

export const newVisit = (refused: string[] = []): VisitState => ({
  held: null,
  copy: 'idle',
  opened: false,
  leftAt: null,
  back: false,
  asking: false,
  outcome: null,
  refused,
});

/** Shorter than this isn't long enough to paste a code and read the total. It's more likely a glance at another tab. */
export const MIN_TIME_AWAY = 10_000;

export function visitReducer(s: VisitState, a: VisitAction): VisitState {
  // Every press starts over, the same code included: they're about to try it, so whatever was asked or answered before is old.
  if (a.type === 'copied') return { ...newVisit(s.refused), held: a.offer, copy: a.copy };
  if (!s.held) return s;
  switch (a.type) {
    // The press is also when they left, because a page that gives way to the store may not get to save anything afterwards.
    case 'opened':
      return { ...s, opened: true, leftAt: a.at };
    case 'left':
      return { ...s, leftAt: a.at };
    case 'back': {
      if (s.leftAt === null) return s;
      const longEnough = a.at - s.leftAt >= MIN_TIME_AWAY;
      return { ...s, leftAt: null, back: s.back || (s.opened && longEnough) };
    }
    case 'ask':
      return { ...s, asking: true, outcome: null };
    case 'not-yet':
      return { ...s, asking: false, back: false };
    case 'answered': {
      const others = s.refused.filter((id) => id !== s.held!.id);
      return {
        ...s,
        asking: false,
        outcome: a.outcome,
        refused: a.outcome === 'refused' ? [...others, s.held.id] : others,
      };
    }
  }
}

const HOUR = 3_600_000;
const keyFor = (domain: string) => `simplycodes:visit:${domain}`;

/** The visit belongs to the tab and survives a reload, which phones often do while someone is at the store. Refused codes are kept for the next tab too. */
function save(domain: string, visit: VisitState) {
  const key = keyFor(domain);
  const at = Date.now();
  try {
    sessionStorage.setItem(key, JSON.stringify({ at, visit }));
    if (visit.refused.length)
      localStorage.setItem(key, JSON.stringify({ at, refused: visit.refused }));
    else localStorage.removeItem(key);
  } catch {
    // Without storage the visit lasts until the page is closed.
  }
}

function read<T>(storage: () => Storage, key: string): T | null {
  try {
    const saved = JSON.parse(storage().getItem(key) ?? 'null') as (T & { at: number }) | null;
    if (saved && Date.now() - saved.at < HOUR) return saved;
    storage().removeItem(key);
    return null;
  } catch {
    return null;
  }
}

/** We can't know what's on the clipboard after a reload, so "copied" never comes back. If they'd left with a code, this counts as coming back from the store. */
export const restoreVisit = (visit: VisitState, now = Date.now()): VisitState =>
  visitReducer({ ...visit, copy: 'idle', asking: false }, { type: 'back', at: now });

function startVisit(domain: string): VisitState {
  const key = keyFor(domain);
  const saved = read<{ visit: VisitState }>(() => sessionStorage, key);
  if (saved?.visit) return restoreVisit({ ...newVisit(), ...saved.visit });
  return newVisit(read<{ refused?: string[] }>(() => localStorage, key)?.refused);
}

export function useStoreVisit(domain: string) {
  const [state, dispatch] = useReducer(visitReducer, domain, startVisit);
  /** For the moment the page is left, when there's no time for another render. */
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
    save(domain, state);
  }, [domain, state]);
  useEffect(() => {
    let away = false;
    const left = () => {
      away = true;
      const action = { type: 'left', at: Date.now() } as const;
      // Written straight away, because a page that's being closed may not get another turn.
      save(domain, visitReducer(latest.current, action));
      dispatch(action);
    };
    const back = () => {
      if (!away) return;
      away = false;
      if (latest.current.opened) track('came_back', latest.current.held?.id);
      dispatch({ type: 'back', at: Date.now() });
    };
    const onVisibility = () => (document.hidden ? left() : back());
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) back();
    };
    document.addEventListener('visibilitychange', onVisibility);
    // Safari doesn't always say the page is hidden when a link takes someone out of it.
    addEventListener('pagehide', left);
    addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      removeEventListener('pagehide', left);
      removeEventListener('pageshow', onShow);
    };
  }, [domain]);

  const openCart = () => {
    track('cart_opened', state.held?.id);
    dispatch({ type: 'opened', at: Date.now() });
  };
  return {
    ...state,
    copyStateOf: (id: string): CopyState => (state.held?.id === id ? state.copy : 'idle'),
    isRefused: (id: string) => state.refused.includes(id),
    /** Copies in the same press that opens the store's cart. Returns whether the cart may open. */
    copyAndGo: (offer: Takeable): boolean => {
      track('copy_requested', offer.id);
      const copied = copyNow(offer.code);
      dispatch({ type: 'copied', offer, copy: copied ? 'copied' : 'blocked' });
      track(copied ? 'copy_done' : 'copy_blocked', offer.id);
      if (copied) {
        track('cart_opened', offer.id);
        dispatch({ type: 'opened', at: Date.now() });
      }
      return copied;
    },
    /** The separate cart link, after a blocked copy. */
    openCart,
    ask: () => dispatch({ type: 'ask' }),
    notYet: () => {
      track('not_yet', state.held?.id);
      dispatch({ type: 'not-yet' });
    },
    answer: (outcome: Outcome) => {
      track(outcome === 'saved' ? 'total_dropped' : 'total_did_not_drop', state.held?.id, outcome);
      dispatch({ type: 'answered', outcome });
    },
  };
}

export type StoreVisit = ReturnType<typeof useStoreVisit>;
