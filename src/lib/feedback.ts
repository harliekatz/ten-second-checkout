/**
 * Whether a code worked, as a shopper reported it. There's no server in this prototype, so an answer stays in this browser, and nothing they type is put in an event.
 * Written for a team to review: a suggested label changes nothing on the page.
 */
import { useSyncExternalStore } from 'react';
import { track } from './events';
import { reviewStates } from './reviewStates';

export interface Feedback {
  worked: boolean;
  /** The label they suggested, if they did. */
  label?: string;
}

/** The longest label already on a card has 18 letters. */
export const LABEL_LENGTH = 40;
const KEY = 'simplycodes:feedback';

const isFeedback = (value: unknown): value is Feedback =>
  typeof value === 'object' && value !== null && typeof (value as Feedback).worked === 'boolean';

function load(): Record<string, Feedback> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, Feedback] => isFeedback(entry[1])),
    );
  } catch {
    return {};
  }
}

function save() {
  try {
    if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all));
    else localStorage.removeItem(KEY);
  } catch {
    // It lasts until the tab closes.
  }
}

let all = load();
if (reviewStates.fresh()) {
  all = {};
  save();
}
/** What a screen reader hears. */
let announcement = '';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
// Another tab with the same page.
addEventListener('storage', (e) => {
  if (e.key !== KEY && e.key !== null) return;
  all = load();
  notify();
});

const describe = (feedback: Feedback | null) => {
  if (!feedback) return 'Answer removed.';
  if (feedback.worked) return 'Thanks.';
  return feedback.label ? 'Sent for review.' : 'Thanks. Reported to our team.';
};

/** null takes the answer back. */
export function giveFeedback(code: string, feedback: Feedback | null) {
  const { [code]: earlier, ...others } = all;
  all = feedback ? { ...others, [code]: feedback } : others;
  announcement = describe(feedback);
  save();
  notify();
  if (feedback && !earlier) track(feedback.worked ? 'code_worked' : 'code_failed', code);
}

export const useFeedback = (code: string): Feedback | undefined =>
  useSyncExternalStore(subscribe, () => all[code]);
export const useFeedbackAnnouncement = () => useSyncExternalStore(subscribe, () => announcement);
