/** Draws the 3D phone away from the page, so nothing it does can hold up scrolling or the search box. The page keeps the time, and tells it how big to be, where the mouse is and whether anyone can see it. */
import font from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url';
import { createPhone } from './phoneScene';
import { moment } from './checkoutScreen';

/** `size` is width, height, how fine to draw, and how tall the phone is. `zero` is when this round of the checkout started, or 0 while it can't be seen. */
export interface ToWorker {
  canvas?: OffscreenCanvas;
  size?: [w: number, h: number, dpr: number, tall: number];
  zero?: number;
  mouse?: [x: number, y: number];
}

/** Ready to take the picture's place, or not able to. */
export type ToPage = 'ready' | 'no';

const me = self as unknown as {
  fonts: FontFaceSet;
  onmessage: (e: MessageEvent<ToWorker>) => void;
  postMessage(m: ToPage): void;
};

let live: Awaited<ReturnType<typeof createPhone>> | null = null;
let size: ToWorker['size'];
let fresh = false;
let zero = 0;
let mx = 0;
let my = 0;
let px = 0;
let py = 0;
let time = 0;
let age = 0;
let last = 0;
let frames = 0;
let raf = 0;
let coarse = false;
let gaps: number[] = [];

/** Watches its own speed. Below about 26 frames a second it draws fewer pixels, and if that isn't enough it leaves it to the picture. A battery saver's 30 is fine. */
function pace(gap: number) {
  if (gap > 400 || gaps.push(gap) < 40) return;
  const mid = gaps.slice(12).sort((a, b) => a - b)[14];
  gaps = [];
  if (mid <= 38) return;
  if (coarse) me.postMessage('no');
  else coarse = fresh = true;
}

function tick(now: number) {
  raf = 0;
  if (!live || !size) return;
  if (fresh) {
    fresh = false;
    live.resize(size[0], size[1], coarse ? 1 : size[2], size[3]);
  }
  if (last) pace(now - last);
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  const soft = 1 - Math.exp(-dt * 3.2);
  last = now;
  // It takes over standing exactly where the picture stood, then eases into its drift.
  if (frames > 1) {
    age += dt;
    time += dt * Math.min(1, age / 1.5);
    px += (mx - px) * soft;
    py += (my - py) * soft;
  }
  live.frame(
    moment(Math.max(0, performance.timeOrigin + performance.now() - zero) / 1000),
    time,
    px,
    py,
  );
  // What it draws reaches the page after this returns, so it says so a frame later.
  if (++frames === 2) me.postMessage('ready');
  wake();
}

function wake() {
  if (live && size && zero && !raf) raf = requestAnimationFrame(tick);
}

me.onmessage = ({ data: d }) => {
  if (d.size) {
    size = d.size;
    fresh = true;
  }
  if (d.mouse) [mx, my] = d.mouse;
  if (d.zero !== undefined) {
    zero = d.zero;
    if (!zero) {
      cancelAnimationFrame(raf);
      raf = last = 0;
    }
  }
  wake();
  if (!d.canvas) return;
  const canvas = d.canvas;
  canvas.addEventListener('webglcontextlost', () => me.postMessage('no'));
  const face = new FontFace('Figtree Variable', `url(${font})`, { weight: '300 900' });
  me.fonts.add(face);
  createPhone(canvas, me.fonts)
    .then((s) => {
      live = s;
      wake();
    })
    .catch(() => me.postMessage('no'));
};
