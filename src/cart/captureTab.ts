/**
 * One picture of a tab the shopper picks, taken with the browser's Screen Capture API. The browser asks every time, and nothing can be captured without its window.
 * Sharing stops as soon as there's one frame, before anything is read. The picture stays in this tab's memory.
 */
import { useSyncExternalStore } from 'react';
import { addPicture } from './draft';
import { warmUpReader } from './readPicture';

/** Phones and some browsers can't share a tab, so they're never offered it. */
export const canCaptureTab =
  typeof navigator !== 'undefined' &&
  !!navigator.mediaDevices?.getDisplayMedia &&
  !matchMedia('(pointer: coarse) and (hover: none)').matches;

/** blocked: the computer said no, not the shopper. empty: it shared, but no picture came through. */
type Status = 'idle' | 'choosing' | 'blocked' | 'empty';

let status: Status = 'idle';
const listeners = new Set<() => void>();
const setStatus = (next: Status) => {
  status = next;
  listeners.forEach((listener) => listener());
};
export const useCaptureStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
  );
export const resetCapture = () => setStatus('idle');

/** Preferences newer than TypeScript's own list. Older browsers ignore them. */
interface CaptureOptions extends DisplayMediaStreamOptions {
  selfBrowserSurface?: 'exclude';
  surfaceSwitching?: 'exclude';
  systemAudio?: 'exclude';
  monitorTypeSurfaces?: 'exclude';
  controller?: unknown;
}
interface CaptureController {
  setFocusBehavior(behavior: 'no-focus-change'): void;
}

const FRAME_TIMEOUT = 3000;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A tab in the background can send an empty frame first. */
function isBlank(canvas: HTMLCanvasElement) {
  const SIZE = 24;
  const small = document.createElement('canvas');
  small.width = SIZE;
  small.height = SIZE;
  const context = small.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(canvas, 0, 0, SIZE, SIZE);
  const greens = context.getImageData(0, 0, SIZE, SIZE).data.filter((_, i) => i % 4 === 1);
  return Math.max(...greens) - Math.min(...greens) < 8;
}

/** The first frame with something on it. */
async function captureFrame(stream: MediaStream): Promise<HTMLCanvasElement | null> {
  const video = document.createElement('video');
  const canvas = document.createElement('canvas');
  const deadline = performance.now() + FRAME_TIMEOUT;
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  try {
    await Promise.race([
      video.play(),
      pause(FRAME_TIMEOUT).then(() => Promise.reject(new Error('No frame arrived'))),
    ]);
    while (performance.now() < deadline) {
      if (video.videoWidth > 1) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')!.drawImage(video, 0, 0);
        if (!isBlank(canvas)) return canvas;
      }
      await pause(80);
    }
    return null;
  } catch {
    return null;
  } finally {
    video.pause();
    video.srcObject = null;
  }
}

const stopSharing = (stream?: MediaStream) => stream?.getTracks().forEach((track) => track.stop());

/** Has to run straight from the press, or the browser won't show its window. */
export async function captureTab(store?: string) {
  if (status === 'choosing') return;
  const Controller = (window as unknown as { CaptureController?: new () => CaptureController })
    .CaptureController;
  const controller = Controller && new Controller();
  // A cart is one tab, so whole screens are left out of the choices. This tab is too.
  const options: CaptureOptions = {
    video: { displaySurface: 'browser' },
    audio: false,
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'exclude',
    systemAudio: 'exclude',
    monitorTypeSurfaces: 'exclude',
    ...(controller && { controller }),
  };
  let stream: MediaStream | undefined;
  setStatus('choosing');
  try {
    const chosen = navigator.mediaDevices.getDisplayMedia(options);
    warmUpReader();
    stream = await chosen;
    try {
      // The answer shows up here, so stay here.
      controller?.setFocusBehavior('no-focus-change');
    } catch {
      // They shared a window, or the browser is older. They come back on their own.
    }
    const frame = await captureFrame(stream);
    stopSharing(stream);
    const picture =
      frame && (await new Promise<Blob | null>((resolve) => frame.toBlob(resolve, 'image/png')));
    if (!picture) {
      setStatus('empty');
      return;
    }
    setStatus('idle');
    addPicture(new File([picture], 'cart.png', { type: 'image/png' }), store);
  } catch (error) {
    const closedTheWindow =
      error instanceof DOMException &&
      error.name === 'NotAllowedError' &&
      !/system/i.test(error.message);
    setStatus(closedTheWindow ? 'idle' : 'blocked');
  } finally {
    stopSharing(stream);
  }
}
