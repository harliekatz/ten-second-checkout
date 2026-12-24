/**
 * What the pages record about how they're used. The log stays in memory: nothing is stored or sent.
 * Events carry an offer's id and never what's on the clipboard, a cart's amounts or a screenshot.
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
  | 'came_back'
  | 'total_dropped'
  | 'total_did_not_drop'
  | 'not_yet'
  | 'details_opened'
  | 'cart_compared';

export interface LoggedEvent {
  name: EventName;
  /** Milliseconds since the page was opened. */
  at: number;
  offer?: string;
  detail?: string;
}

export const eventLog: LoggedEvent[] = [];

export function track(name: EventName, offer?: string, detail?: string) {
  const event: LoggedEvent = { name, at: Math.round(performance.now()), offer, detail };
  eventLog.push(event);
  if (import.meta.env.DEV) console.debug('[event]', event);
}

/** Every link to a store goes through here. */
export const trackStoreLink = (url: string, offer?: string) => track('store_link', offer, url);
