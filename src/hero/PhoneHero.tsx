/**
 * The homepage's opening: search on the left, and on the right a phone at a store's checkout. A code goes in, the total runs down, it holds long enough to read, then starts over. The store, the code and the amounts are made up.
 * It opens as a picture, with the part of the checkout that changes drawn over it on a 2D canvas. Meanwhile the same phone in 3D is set up in a worker and takes the picture's place, with a slow drift and a lean toward the mouse. On the page's own thread that setup held up the first scroll, so it must stay off it.
 * Where the 3D one can't run well, the picture carries on. Someone who asked for less motion gets the picture with the code already applied.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motionAllowed } from '@/lib/motion';
import { BOX, fonts, moment, paint, tilted } from './checkoutScreen';
import type { ToPage, ToWorker } from './phone.worker';

const AT = '/hero/still';
const SAYS = 'SAVE20 takes the total from $85.00 to $68.00, so $17.00 is saved.';

/** A length in phone heights, which the styles call --tall. */
const tall = (n: number) => `calc(var(--tall) * ${n.toFixed(5)})`;
const LAID = {
  left: `calc(50% + ${tall(BOX.left)})`,
  top: `calc(50% + ${tall(BOX.top)})`,
  width: tall(BOX.w),
  height: tall(BOX.h),
};

/** Worth trying in 3D: the browser can draw in a worker, and nobody asked to save data. */
const canRun3D = () =>
  typeof Worker === 'function' &&
  'transferControlToOffscreen' in HTMLCanvasElement.prototype &&
  !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
/** One clock for the page and the worker. */
const now = () => performance.timeOrigin + performance.now();

export function PhoneHero({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(() => !motionAllowed());
  useEffect(() => {
    if (still) return;
    const el = root.current!;
    const cv = canvas.current!;
    const zone = art.current!;
    const x = cv.getContext('2d');
    if (!x) {
      setStill(true);
      return;
    }
    let gone = false;
    let ready = false;
    let begun = false;
    let near = false;
    let raf = 0;
    let t = 0;
    let k = 0;
    let zero = 0;
    let kept = 0;
    let worker: Worker | null = null;
    let glass: HTMLCanvasElement | null = null;
    const off = new AbortController();
    const ask = (m: ToWorker, move: Transferable[] = []) => worker?.postMessage(m, move);

    // The picture's own moving part.
    const draw = () => {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      paint(x, t, tilted(k));
    };
    const tick = () => {
      raf = 0;
      const n = moment((now() - zero) / 1000);
      if (n !== t) {
        t = n;
        draw();
      }
      go();
    };
    const go = () => {
      if (ready && zero && !raf && el.dataset.deep === undefined) raf = requestAnimationFrame(tick);
    };
    const size = () => {
      // As fine as the screen it's on, and twice as fine on a coarse one.
      const n = (cv.clientHeight / BOX.h) * Math.min(3, Math.max(2, devicePixelRatio));
      if (ready && n && Math.abs(n - k) >= 1) {
        k = n;
        cv.width = Math.round(BOX.w * k);
        cv.height = Math.round(BOX.h * k);
        draw();
      }
      const w = zone.clientWidth;
      const h = zone.clientHeight;
      if (w && h)
        ask({
          size: [
            w,
            h,
            Math.min(3, Math.max(2, devicePixelRatio * 1.5), Math.sqrt(8e6 / (w * h))),
            parseFloat(getComputedStyle(zone.querySelector('.again')!).height),
          ],
        });
    };

    // Out of sight, everything waits, and picks up where it was.
    const look = () => {
      const on = ready && begun && near && !document.hidden;
      if (on === !!zero) return;
      if (on) {
        zero = now() - kept;
        go();
      } else {
        kept = now() - zero;
        zero = 0;
        cancelAnimationFrame(raf);
        raf = 0;
      }
      ask({ zero });
    };
    // It starts the moment it can be seen. On a small screen that can be after a little scrolling.
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= innerHeight / 2)
          begun = true;
        look();
      },
      { threshold: [0, 0.25, 0.5, 0.75] },
    );
    const ro = new ResizeObserver(size);
    document.addEventListener('visibilitychange', look, { signal: off.signal });

    const backToPicture = () => {
      worker?.terminate();
      worker = null;
      glass?.remove();
      glass = null;
      delete el.dataset.deep;
      if (!gone) go();
    };
    if (canRun3D()) {
      try {
        worker = new Worker(new URL('./phone.worker.ts', import.meta.url), { type: 'module' });
        glass = document.createElement('canvas');
        glass.className = 'deep';
        glass.setAttribute('aria-hidden', 'true');
        zone.append(glass);
        worker.onmessage = ({ data }: MessageEvent<ToPage>) => {
          if (data === 'ready') el.dataset.deep = '';
          else backToPicture();
        };
        worker.onerror = (e) => {
          e.preventDefault();
          backToPicture();
        };
        const far = glass.transferControlToOffscreen();
        ask({ canvas: far }, [far]);
        size();
        addEventListener(
          'pointermove',
          (e) => {
            if (e.pointerType === 'mouse' && zero)
              ask({ mouse: [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1] });
          },
          { passive: true, signal: off.signal },
        );
      } catch {
        backToPicture();
      }
    }

    fonts().then(
      () => {
        if (gone) return;
        ready = true;
        size();
        el.dataset.live = el.dataset.on = '';
        ro.observe(zone);
        io.observe(zone);
      },
      () => {
        if (!gone) setStill(true);
      },
    );
    return () => {
      gone = true;
      off.abort();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      backToPicture();
      delete el.dataset.live;
    };
  }, [still]);
  return (
    <div className="open" ref={root} data-phone="" data-on={still ? '' : undefined}>
      <section className="hero wrap" aria-label="Find codes">
        <div className="say">{children}</div>
        <div className="art">
          <div className="hand" ref={art}>
            <img className="glow" src={`${AT}-floor.webp`} alt="" width={1200} height={340} />
            <img
              className="held"
              src={`${AT}-${still ? 'after' : 'before'}.webp`}
              alt=""
              width={1600}
              height={2000}
              fetchPriority="high"
            />
            {!still && <canvas ref={canvas} style={LAID} aria-hidden="true" />}
            <img
              className="held sheen"
              src={`${AT}-sheen.webp`}
              alt=""
              width={1600}
              height={2000}
            />
            <span className="again" role="img" aria-label={`Example checkout. ${SAYS}`} />
          </div>
        </div>
      </section>
    </div>
  );
}
