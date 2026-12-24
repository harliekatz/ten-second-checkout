/**
 * The cart a shopper chose to show us, on its way from one page to the next.
 * It lives in memory. When someone leaves for the store, useReturn keeps the numbers in this tab for an hour, without the picture.
 * The picture is never sent anywhere, and isn't read automatically.
 */
import { useSyncExternalStore } from 'react';
import type { CartTotals, Cents } from './compareCodes';
import type { SampleCart } from './sampleCarts';

/** One product in a cart. Either price can be missing while someone is fixing it. */
export interface CartItem {
  key: number;
  name: string;
  quantity?: number;
  fullPrice?: Cents;
  price?: Cents;
}

export interface Draft {
  from: SampleCart | 'own' | 'typed';
  picture?: File;
  store?: string;
  items?: CartItem[];
  totals?: CartTotals;
}

interface State {
  draft: Draft | null;
  /** What they gave us wasn't a picture. */
  notAPicture: boolean;
}

let state: State = { draft: null, notAPicture: false };
const listeners = new Set<() => void>();

const update = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};
export const setDraft = (draft: Draft | null) => update({ draft, notAPicture: false });
export const currentDraft = () => state.draft;
export const useDraft = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

/** A picture from anywhere, pasted or chosen. */
export function addPicture(file: File | undefined, store?: string) {
  if (!file) return;
  const isPicture = file.type.startsWith('image/');
  update({
    draft: isPicture ? { from: 'own', picture: file, store } : state.draft,
    notAPicture: !isPicture,
  });
}

/** Tells two pictures apart. Pasted ones all have the same name. */
export const pictureKey = (picture?: File) => picture && `${picture.name}-${picture.lastModified}`;

/** Opens the file chooser. Changing your mind leaves the page as it was. */
export function openFilePicker(store?: string) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.hidden = true;
  document.body.append(input);
  input.addEventListener('change', () => {
    addPicture(input.files?.[0], store);
    input.remove();
  });
  input.addEventListener('cancel', () => input.remove());
  input.click();
}
