/** Copying a store's codes. The page says a copy worked only when it did, and shows the code when it didn't. */
import { useCallback, useState, useSyncExternalStore } from 'react';
import { copyNow } from '@/lib/clipboard';
import { track } from '@/lib/events';
import { useLastDeparture } from './useReturn';

export type CopyResult = { code: string; copied: boolean } | null;

export function useCopyCode() {
  const [result, setResult] = useState<CopyResult>(null);
  /** Copies in the same press that opens the store's cart. Returns whether the cart may open. */
  const copyCode = useCallback((code: string): boolean => {
    track('copy_requested', code);
    const copied = copyNow(code);
    setResult({ code, copied });
    track(copied ? 'copy_done' : 'copy_blocked', code);
    if (copied) {
      latest = code;
      listeners.forEach((listener) => listener());
      track('cart_opened', code);
    }
    return copied;
  }, []);
  return { result, copyCode };
}

/** What a screen reader hears after a copy. */
export const describeCopy = (result: CopyResult) =>
  !result
    ? ''
    : result.copied
      ? `${result.code} copied.`
      : `Copying was blocked. The code is ${result.code}.`;

/** Shared by every button, so only one of them says it copied. */
let latest: string | null = null;
const listeners = new Set<() => void>();

/** The code copied last, on this visit or before going to the store and back. */
export function useLastCopied() {
  const beforeLeaving = useLastDeparture();
  const now = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => latest,
  );
  return now ?? beforeLeaving;
}
