/** A picture of a cart, on its way from one page to the next. It's only in memory, and it's never sent anywhere. */
import { useSyncExternalStore } from 'react';

export interface Draft {
  /** Missing when they chose to type instead. */
  picture?: File;
  /** Missing until we know whose cart it is. */
  store?: string;
}

export const NOT_A_PICTURE = 'That file isn’t a picture. Try a PNG or JPG.';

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
export const useDraft = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

/** A picture from anywhere: pasted, chosen or captured. */
export function addPicture(file: File | undefined, store?: string) {
  if (!file) return;
  const isPicture = file.type.startsWith('image/');
  update({
    draft: isPicture ? { picture: file, store } : state.draft,
    notAPicture: !isPicture,
  });
}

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
