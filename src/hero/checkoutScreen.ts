/**
 * The part of the phone's checkout that changes, drawn by hand so the total can really count down: the promo field, the sums, what was saved, and the button under them. The rest of the screen is a picture.
 * Measured in the phone's own pixels, 390 across. The same drawing is used twice: tilted over the picture (PhoneHero), and straight on as a texture for the 3D phone (phoneScene).
 */
export const SCREEN = { w: 390, h: 844, /** The strip this file draws. */ top: 300, tall: 452 };
export const SCALE = 3;
export const COLOR = {
  page: '#101413',
  card: '#1a201d',
  key: '#2c3431',
  line: '#2a312e',
  edge: '#4a544f',
  text: '#f3f6f4',
  dim: '#a3ada8',
  green: '#03ff88',
  tint: '#0b3823',
  ink: '#04140c',
};

const FACE = "'Figtree Variable', system-ui, sans-serif";
const CODE = 'SAVE20';
const BEFORE = 8500;
const OFF = 1700;
const L = 24;
const R = 366;

/** How the phone stands, in degrees, how wide the camera sees, and how tall the phone is next to the picture it's in. The styles use the last one too. */
export const POSE = { pitch: -3, yaw: -32, roll: -6.5 };
export const VIEW = 20;
export const FILL = 0.86;

/** The phone with its frame, and how far the glass stands in front of its middle. */
const BODY = SCREEN.h + 22;
const FRONT = 24.6;

/** Where a point on the screen lands on a canvas, and which way things lie around there, as a canvas transform. */
export interface Lens {
  /** The part of the screen it covers. */
  page: [X: number, Y: number, w: number, h: number];
  at(X: number, Y: number): [x: number, y: number];
  near(X: number, Y: number): [a: number, b: number, c: number, d: number, e: number, f: number];
}

/** The screen seen straight on. */
export const straight = (k: number): Lens => ({
  page: [0, SCREEN.top, SCREEN.w, SCREEN.tall],
  at: (X, Y) => [X * k, (Y - SCREEN.top) * k],
  near: () => [k, 0, 0, k, 0, -SCREEN.top * k],
});

/** The screen on the standing phone, measured in phone heights from the middle of its picture. */
const stood = (() => {
  const D = Math.PI / 180;
  const [cx, sx, cy, sy, cz, sz] = [POSE.pitch, POSE.yaw, POSE.roll].flatMap((d) => [
    Math.cos(d * D),
    Math.sin(d * D),
  ]);
  const far = 1 / FILL / 2 / Math.tan((VIEW / 2) * D);
  // The same order of turns as the 3D phone: roll, then pitch, then yaw. Down the screen is down the page.
  const right = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz];
  const down = [cy * sz - sy * sx * cz, -cx * cz, -sy * sz - cy * sx * cz];
  const out = [sy * cx, -sx, cy * cx];
  return (X: number, Y: number) => {
    const u = X - SCREEN.w / 2;
    const v = Y - SCREEN.h / 2;
    const [x, y, z] = [0, 1, 2].map((i) => (right[i] * u + down[i] * v + out[i] * FRONT) / BODY);
    const f = far / (far - z);
    const turn = (w: number[]) => {
      const g = (f * f * w[2]) / far;
      return [(w[0] * f + x * g) / BODY, -(w[1] * f + y * g) / BODY];
    };
    return { x: x * f, y: -y * f, along: turn(right), down: turn(down) };
  };
})();

/** The piece of the screen the page draws over the picture. It stops short of the glass's edges. */
const PIECE = { left: 14, right: 376, top: SCREEN.top, foot: SCREEN.top + SCREEN.tall - 3 };

/** The box around that piece, in phone heights from the middle of the picture. */
export const BOX = (() => {
  const c = [
    [PIECE.left, PIECE.top],
    [PIECE.right, PIECE.top],
    [PIECE.right, PIECE.foot],
    [PIECE.left, PIECE.foot],
  ].map(([X, Y]) => stood(X, Y));
  const x = c.map((p) => p.x);
  const y = c.map((p) => p.y);
  const left = Math.min(...x);
  const top = Math.min(...y);
  return { left, top, w: Math.max(...x) - left, h: Math.max(...y) - top };
})();

/** The standing screen, on a canvas that fills BOX. `k` is how many of its pixels make one phone height. */
export const tilted = (k: number): Lens => ({
  page: [PIECE.left, PIECE.top, PIECE.right - PIECE.left, PIECE.foot - PIECE.top],
  at: (X, Y) => {
    const p = stood(X, Y);
    return [(p.x - BOX.left) * k, (p.y - BOX.top) * k];
  },
  near: (X, Y) => {
    const p = stood(X, Y);
    const [a, b] = p.along.map((n) => n * k);
    const [c, d] = p.down.map((n) => n * k);
    return [a, b, c, d, (p.x - BOX.left) * k - a * X - c * Y, (p.y - BOX.top) * k - b * X - d * Y];
  },
});

/** Phosphor's filled check, on its own 256-pixel grid. */
const CHECK =
  'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z';

/** Seconds from the first letter to the last cent. */
export const LONG = 2.05;
const go = (t: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return 1 - (1 - k) ** 3;
};

/** Type it, press Apply, then the total runs down while the saving runs up. */
const when = (t: number) => ({
  typed: Math.min(CODE.length, Math.max(0, Math.ceil(t / 0.065))),
  press: t > 0.52 && t < 0.68 ? 1 : 0,
  on: go(t, 0.66, 0.86),
  row: go(t, 0.74, 1.08),
  save: go(t, 0.86, 1.24),
  sum: go(t, 0.9, LONG),
});

/** Seconds it rests on the final total, and on the empty field before the next time. */
const READ = 3;
const REST = 0.7;
const BACK = LONG / 9;

/** How far into the checkout it is, some seconds after it started. The page and the worker both ask this, so one can take over from the other mid-letter. */
export const moment = (s: number) => {
  const p = s % (LONG + READ + BACK + REST);
  const back = p - LONG - READ;
  return p < LONG ? p : back < 0 ? LONG : Math.max(0, LONG - back * 9);
};

export const fonts = (set: FontFaceSet = document.fonts) =>
  Promise.all(
    [550, 650, 700, 800].map((w) => set.load(`${w} 20px 'Figtree Variable'`, '$0123456789 SAVE')),
  );

/** Boxes have their corners put in place one point at a time, and words are drawn along the way the screen lies where they are, so all of it is as sharp as the canvas. */
export function paint(x: CanvasRenderingContext2D, t: number, lens: Lens) {
  const s = when(t);
  const C = COLOR;
  const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
  const by = (X: number, Y: number) => x.setTransform(...lens.near(X, Y));
  const box = (X: number, Y: number, w: number, h: number, r: number) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.beginPath();
    const n = r ? 10 : 0;
    const corners = [
      [X + w - r, Y + r, -1],
      [X + w - r, Y + h - r, 0],
      [X + r, Y + h - r, 1],
      [X + r, Y + r, 2],
    ];
    for (const [cx, cy, from] of corners)
      for (let i = 0; i <= n; i++) {
        const a = ((from + (n ? i / n : 0)) * Math.PI) / 2;
        x.lineTo(...lens.at(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
      }
    x.closePath();
    by(X + w / 2, Y + h / 2);
  };
  const block = (X: number, Y: number, w: number, h: number, color: string) => {
    box(X, Y, w, h, 0);
    x.fillStyle = color;
    x.fill();
  };
  const say = (
    words: string,
    X: number,
    Y: number,
    size: number,
    weight: number,
    color: string,
    side: 'left' | 'center' | 'right' = 'left',
    track = -0.012,
  ) => {
    x.font = `${weight} ${size}px ${FACE}`;
    x.letterSpacing = `${size * track}px`;
    x.fillStyle = color;
    x.textAlign = side;
    x.textBaseline = 'middle';
    by(X + { left: 0.5, center: 0, right: -0.5 }[side] * x.measureText(words).width, Y);
    x.fillText(words, X, Y + size * 0.03);
  };
  /** Every figure gets the same width, so an amount that's changing doesn't shiver. */
  const sum = (
    words: string,
    X: number,
    Y: number,
    size: number,
    weight: number,
    color: string,
    tight: number,
  ) => {
    x.font = `${weight} ${size}px ${FACE}`;
    x.letterSpacing = '0px';
    x.fillStyle = color;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const one = x.measureText('0').width;
    let at = X;
    for (const c of [...words].reverse()) {
      const w = /\d/.test(c) ? one : x.measureText(c).width;
      by(at - w / 2, Y);
      x.fillText(c, at - w / 2, Y + size * 0.03);
      at -= w + size * tight;
    }
  };
  x.globalAlpha = 1;
  block(...lens.page, C.page);

  // The promo field, before and after.
  const F = 320;
  const H = 56;
  const mid = F + H / 2;
  if (s.on < 1) {
    box(L + 0.75, F + 0.75, R - L - 1.5, H - 1.5, 13);
    x.lineWidth = 1.5;
    x.strokeStyle = s.typed ? C.text : C.edge;
    x.stroke();
    if (s.typed) {
      say(CODE.slice(0, s.typed), L + 17, mid, 18, 650, C.text, 'left', 0.01);
      if (s.typed < CODE.length)
        block(L + 19 + x.measureText(CODE.slice(0, s.typed)).width, mid - 11, 2, 22, C.green);
    } else say('Promo code', L + 17, mid, 18, 500, C.dim);
    box(R - 88, F + 6, 82, H - 12, 9);
    x.fillStyle = s.press ? '#45504b' : C.key;
    x.fill();
    say('Apply', R - 47, mid, 17, 650, C.text, 'center');
  }
  if (s.on > 0) {
    x.globalAlpha = s.on;
    box(L, F, R - L, H, 13);
    x.fillStyle = C.page;
    x.fill();
    x.fillStyle = C.tint;
    x.fill();
    box(L + 1, F + 1, R - L - 2, H - 2, 12);
    x.lineWidth = 2;
    x.strokeStyle = C.green;
    x.stroke();
    x.save();
    const c = (25 / 256) * (0.6 + 0.4 * s.on);
    by(L + 28, mid);
    x.translate(L + 28, mid);
    x.scale(c, c);
    x.translate(-128, -128);
    x.fillStyle = C.green;
    x.fill(new Path2D(CHECK));
    x.restore();
    say(CODE, L + 50, mid, 18, 700, '#eafff4', 'left', 0.01);
    say('Applied', R - 17, mid, 17, 600, C.green, 'right');
    x.globalAlpha = 1;
  }

  // The sums. The saving opens a line of its own.
  let y = F + H + 34;
  const line = (k: string, v: string, color = C.text) => {
    say(k, L, y, 18, 500, color === C.text ? C.dim : color);
    sum(v, R, y, 18, 600, color, -0.012);
  };
  line('Subtotal', usd(BEFORE));
  y += 34;
  line('Shipping', 'Free');
  y += 34 * s.row;
  if (s.row > 0) {
    x.globalAlpha = Math.max(0, s.row * 1.6 - 0.6);
    line('Promo code', `−${usd(OFF)}`, C.green);
    x.globalAlpha = 1;
  }
  y += 27;
  block(L, y, R - L, 1, C.line);
  y += 38;
  say('Total', L, y, 23, 700, C.text, 'left', -0.02);
  sum(usd(BEFORE - Math.round(OFF * s.sum)), R + 1, y, 47, 800, C.text, -0.045);
  y += 40;
  if (s.save > 0) {
    const h = 56 * s.save;
    x.save();
    x.globalAlpha = Math.min(1, s.save * 1.8);
    box(L, y, R - L, h, Math.min(13, h / 2));
    x.fillStyle = C.green;
    x.fill();
    x.clip();
    say('You saved', L + 18, y + h / 2, 19, 650, C.ink);
    sum(usd(Math.round(OFF * s.sum)), R - 18, y + h / 2, 25, 800, C.ink, -0.035);
    x.restore();
    y += 70 * s.save;
  }
  box(L, y, R - L, 56, 13);
  x.fillStyle = C.key;
  x.fill();
  say('Place order', 195, y + 28, 18, 650, C.text, 'center');
}
