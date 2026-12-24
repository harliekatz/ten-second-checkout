/** Copying a code from a list. It says it worked only when it did, and shows the code when it didn't. */
import { useLayoutEffect, useRef, useState } from 'react';
import { copy, copyNow } from '@/lib/clipboard';
import { track } from '@/lib/events';

/** The part of an offer that copying needs. */
export interface Takeable {
  /** What the event log calls it. */
  id: string;
  code: string;
}

export type CopyState = 'idle' | 'copied' | 'blocked';
export type CopyResult = { code: string; state: 'copied' | 'blocked' } | null;

/** A write can hang behind a permission prompt. After this long the page shows the code, and a late success corrects it. */
const COPY_TIMEOUT = 1500;

export function useCopyCode() {
  const [result, setResult] = useState<CopyResult>(null);
  const latest = useRef(0);

  /** Copies and stays on the page. */
  const copyOnly = ({ id, code }: Takeable) => {
    const mine = ++latest.current;
    const settle = (state: 'copied' | 'blocked') => {
      if (mine !== latest.current) return;
      setResult({ code, state });
      track(state === 'copied' ? 'copy_done' : 'copy_blocked', id);
    };
    track('copy_requested', id);
    const timer = setTimeout(() => settle('blocked'), COPY_TIMEOUT);
    copy(code)
      .then(
        () => settle('copied'),
        () => settle('blocked'),
      )
      .finally(() => clearTimeout(timer));
  };

  /** Copies in the same press that opens the store's cart. Returns whether the cart may open. */
  const copyAndGo = ({ id, code }: Takeable): boolean => {
    latest.current++;
    track('copy_requested', id);
    const copied = copyNow(code);
    setResult({ code, state: copied ? 'copied' : 'blocked' });
    track(copied ? 'copy_done' : 'copy_blocked', id);
    if (copied) track('cart_opened', id);
    return copied;
  };

  const stateOf = (code: string): CopyState => (result?.code === code ? result.state : 'idle');
  return { result, stateOf, copyOnly, copyAndGo };
}

/** What a screen reader hears after a copy. */
export const describeCopy = (result: CopyResult) =>
  !result
    ? ''
    : result.state === 'copied'
      ? `${result.code} copied.`
      : `Copying was blocked. The code is ${result.code}.`;

/** After a blocked copy the code is selected as plain text, ready to copy by hand, and the keyboard moves on to the cart link. */
export function useBlockedCopy(blocked: boolean) {
  const codeRef = useRef<HTMLElement>(null);
  const cartRef = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (!blocked || !codeRef.current) return;
    const focused = document.activeElement;
    if (!focused || focused === document.body) cartRef.current?.focus({ preventScroll: true });
    getSelection()?.selectAllChildren(codeRef.current);
  }, [blocked]);
  return { codeRef, cartRef };
}
