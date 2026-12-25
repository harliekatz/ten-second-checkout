/** What a page keeps in this tab. Storage can be full or switched off, and then it only lasts until the page is left. ?fresh ignores what was kept. */
import { reviewStates } from './reviewStates';

const PREFIX = 'simplycodes:';

export function readSession<T>(key: string): T | null {
  if (reviewStates.fresh()) return null;
  try {
    return JSON.parse(sessionStorage.getItem(PREFIX + key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

/** null forgets it. */
export function writeSession(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // It lasts until the page is left.
  }
}
