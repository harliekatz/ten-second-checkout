/**
 * "Show code": one press uncovers the code, copies it and opens the store's cart in a new tab.
 * The press itself copies, because browsers don't allow it later. Then the cover slides off, the copy icon turns into a check, and the cart opens. The code is still there when they come back, and pressing it does the same again.
 * If the browser refuses to copy, the code is shown and selected, with a link to the cart beside it. If it holds the new tab back, the next press opens it.
 */
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import type { CartLink } from '@/data/offers';
import { useLastCopied, type CopyResult } from '@/hooks/useCopyCode';
import { rememberDeparture } from '@/hooks/useReturn';
import { track, trackStoreLink } from '@/lib/events';
import { motionAllowed } from '@/lib/motion';
import { isModified } from '@/lib/router';

/** When the check shows, after a press that slides the cover off. The slide itself is 360 ms, in store.css. */
const CHECK_DELAY = 480;
/** When the cart opens. Safari only lets a page open a tab within about a second of the press, and only from a timer the press sets itself. */
const OPEN_AFTER_SLIDE = 860;
/** The same when nothing slides: long enough to see that it copied. */
const OPEN_DELAY = 650;
/** A second press this soon is part of a double click, so it does nothing more. */
const DOUBLE_PRESS = 500;
/** How long the button says it copied. */
const CONFIRM_MS = 1600;
const NEW_TAB = { target: '_blank', rel: 'noopener' };

let openingCart: ReturnType<typeof setTimeout> | undefined;
/** Going somewhere else in the moment before the store opens calls it off. */
export const cancelOpeningCart = () => clearTimeout(openingCart);

const isMiddleClick = (e: MouseEvent) => e.button === 1;

interface Props {
  code: string;
  title: string;
  storeName: string;
  cart: CartLink;
  shown: boolean;
  onShow: () => void;
  /** Returns whether it copied. */
  onCopy: (code: string) => boolean;
  result: CopyResult;
}

export function ShowCode(props: Props) {
  const { code, result } = props;
  return result?.code === code && !result.copied ? (
    <CopyBlocked {...props} />
  ) : (
    <CodeLink {...props} />
  );
}

/** The cover, with one corner turned back. `off` peels the rest of it away. */
const Lid = ({ off, onPeeled }: { off?: boolean; onPeeled?: () => void }) => (
  <span
    className="lid"
    data-off={off || undefined}
    aria-hidden="true"
    onAnimationEnd={(e) => {
      if (e.animationName === 'lid-peel') onPeeled?.();
    }}
  >
    <span className="lid-face">Show code</span>
    <span className="lid-fold">
      <span />
    </span>
  </span>
);

function CodeLink({ code, title, storeName, cart, shown, onShow, onCopy }: Props) {
  const lastPress = useRef(-DOUBLE_PRESS);
  const [step, setStep] = useState<'sliding' | 'copied' | null>(null);
  const [peeling, setPeeling] = useState(false);
  const [opening, setOpening] = useState(false);
  const [heldBack, setHeldBack] = useState(false);
  const copiedLast = useLastCopied() === code;
  const uncovered = shown || copiedLast;
  useEffect(() => {
    if (!step) return;
    const timer = setTimeout(
      () => setStep(step === 'sliding' ? 'copied' : null),
      step === 'sliding' ? CHECK_DELAY : CONFIRM_MS,
    );
    return () => clearTimeout(timer);
  }, [step]);

  const showCopyAndOpen = (e: MouseEvent) => {
    const isDoublePress = e.detail > 1 || e.timeStamp - lastPress.current < DOUBLE_PRESS;
    lastPress.current = e.timeStamp;
    if (isDoublePress) {
      e.preventDefault();
      return;
    }
    onShow();
    // Nothing opens with an empty clipboard.
    if (!onCopy(code)) {
      e.preventDefault();
      return;
    }
    rememberDeparture(code);
    trackStoreLink(cart.url, code);
    const slides = !uncovered && motionAllowed();
    setPeeling(slides);
    setStep(slides ? 'sliding' : 'copied');
    setHeldBack(false);
    // Asking for a tab or window of its own opens it straight away, and so does pressing again after the browser held one back.
    const opensItself = heldBack || e.button > 0 || e.altKey || isModified(e);
    setOpening(!opensItself);
    if (opensItself) return;
    e.preventDefault();
    cancelOpeningCart();
    openingCart = setTimeout(
      () => {
        const opened = window.open(cart.url, '_blank');
        if (opened) opened.opener = null;
        else setHeldBack(true);
      },
      slides ? OPEN_AFTER_SLIDE : OPEN_DELAY,
    );
  };

  const place = cart.opens ?? cart.label;
  const where = cart.opens ?? `${cart.label} at ${storeName}`;
  return (
    <a
      className={`${uncovered ? 'code-link' : 'show-code'} act`}
      href={cart.url}
      {...NEW_TAB}
      onClick={showCopyAndOpen}
      onAuxClick={(e) => {
        if (isMiddleClick(e)) showCopyAndOpen(e);
      }}
      data-took={(copiedLast && step !== 'sliding') || undefined}
      data-sliding={step === 'sliding' || undefined}
      data-now={step === 'copied' || undefined}
      data-held={heldBack || undefined}
    >
      {uncovered && (
        <>
          <span className="code-text" data-long={code.length > 12 || undefined}>
            <b>{code}</b>
          </span>{' '}
          <span className="code-icons">
            <span className="copy-icon" aria-hidden="true">
              <Copy size={25} />
              <ArrowUpRight size={13} weight="bold" />
            </span>
            <Check size={24} weight="bold" aria-hidden="true" />
          </span>
        </>
      )}
      <span key="tip" className="code-tip" aria-hidden="true">
        {heldBack ? (
          `Copied. Press again to open ${place}`
        ) : step === 'copied' ? (
          opening ? (
            `Copied. Opening ${place}…`
          ) : (
            'Copied'
          )
        ) : (
          <>
            <span className="tip-hover">Copy & open {place}</span>
            <span className="tip-touch">
              {cart.opens ? `Copies & opens ${cart.opens}` : `Copies code & opens ${cart.label}`}
            </span>
          </>
        )}
      </span>
      <span key="name" className="sr">
        {uncovered
          ? `${copiedLast ? 'Copied. Copy again' : 'Copy'} and open ${where} in a new tab, ${title}`
          : `Show code for ${title}. Copies it and opens ${where} in a new tab`}
      </span>
      {(!uncovered || peeling) && (
        <Lid key="lid" off={uncovered} onPeeled={() => setPeeling(false)} />
      )}
    </a>
  );
}

/** The browser refused, so the code is selected for them to copy, and the store is one press away. */
function CopyBlocked({ code, cart }: Props) {
  const text = useRef<HTMLElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (!text.current) return;
    const focused = document.activeElement;
    if (!focused || focused === document.body) link.current?.focus({ preventScroll: true });
    getSelection()?.selectAllChildren(text.current);
  }, []);
  const leave = () => {
    track('cart_opened', code);
    rememberDeparture(code);
    trackStoreLink(cart.url, code);
  };
  return (
    <div className="copy-blocked">
      <p className="blocked-note">
        <b ref={text}>{code}</b>
        <span>
          <WarningCircle size={16} weight="fill" aria-hidden="true" />
          Your browser blocked the copy. Copy it here first.
        </span>
      </p>
      <a
        className="btn"
        ref={link}
        href={cart.url}
        {...NEW_TAB}
        onClick={leave}
        onAuxClick={(e) => {
          if (isMiddleClick(e)) leave();
        }}
      >
        Open {cart.opens ?? cart.label}
        <ArrowUpRight size={17} weight="bold" aria-hidden="true" />
        <span className="sr"> in a new tab</span>
      </a>
    </div>
  );
}
