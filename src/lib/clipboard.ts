import { reviewStates } from './reviewStates';

/**
 * Copies inside the press itself, so a link that also opens a cart knows first whether the copy worked. If it didn't, nothing opens.
 * The newer clipboard call answers later, and by then the page may have lost focus and been refused.
 */
export function copyNow(text: string): boolean {
  if (reviewStates.copyBlocked()) return false;
  const focused = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.setAttribute('aria-hidden', 'true');
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Refused. The caller shows the code instead.
  }
  field.remove();
  focused?.focus({ preventScroll: true });
  return copied;
}

/** For a button that copies and stays on the page. */
export const copy = (text: string): Promise<void> =>
  !reviewStates.copyBlocked() && navigator.clipboard
    ? navigator.clipboard.writeText(text)
    : Promise.reject(new Error('Clipboard unavailable'));
