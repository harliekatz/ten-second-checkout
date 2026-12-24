import { useEffect } from 'react';
import { reviewStates } from '@/lib/reviewStates';
import { currentDraft, setDraft, useDraft } from './draft';

/** The cart someone added for this store, and the way to put it away again. */
export function useStoreCart(domain: string) {
  const { draft } = useDraft();
  useEffect(() => {
    const sample = reviewStates.sampleCart();
    if (currentDraft()?.store === domain) return;
    if (domain === 'vistaprint.com' && sample) setDraft({ from: sample, store: domain });
    else if (currentDraft()) setDraft(null);
  }, [domain]);
  return {
    open: draft?.store === domain,
    close: () => {
      setDraft(null);
      // The button that opened it. Without one, the page's heading.
      setTimeout(() =>
        (
          document.querySelector<HTMLElement>('.match, .who .up button') ??
          document.querySelector<HTMLElement>('h1')
        )?.focus(),
      );
    },
  };
}
