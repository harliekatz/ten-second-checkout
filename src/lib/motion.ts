import { reviewStates } from './reviewStates';

/** Lets the styles switch animation off for ?motion=off, as they already do for the device's own setting. */
export function setUpMotion(root = document.documentElement) {
  root.dataset.motion = reviewStates.motionOff() ? 'off' : 'on';
}

export const motionAllowed = () =>
  document.documentElement.dataset.motion !== 'off' &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches;
