/**
 * What the pages record about how they're used. The log stays in memory: nothing is stored or sent.
 * Events carry a code's name and never what's on the clipboard, a cart's amounts, a picture or anything typed.
 * To connect it to analytics, send each event from track().
 */
export type EventName =
  | 'view'
  | 'store_searched'
  | 'copy_requested'
  | 'copy_done'
  | 'copy_blocked'
  | 'cart_opened'
  | 'store_link'
  | 'details_opened'
  | 'code_worked'
  | 'code_failed'
  | 'cart_compared';

export interface LoggedEvent {
  name: EventName;
  /** Milliseconds since the page was opened. */
  at: number;
  code?: string;
  detail?: string;
}

export const eventLog: LoggedEvent[] = [];

export function track(name: EventName, code?: string, detail?: string) {
  const event: LoggedEvent = { name, at: Math.round(performance.now()), code, detail };
  eventLog.push(event);
  if (import.meta.env.DEV) console.debug('[event]', event);
}

/** Every link to a store goes through here. */
export const trackStoreLink = (url: string, code?: string) => track('store_link', code, url);
