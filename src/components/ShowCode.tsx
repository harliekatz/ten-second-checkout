/**
 * "Show code", then the code itself. The first press uncovers it. The next one copies it, shows that it copied, and opens the store's cart in a new tab.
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

/** Long enough to see that it copied. Then the store opens. */
const OPEN_DELAY = 650;
/** A second press this soon is part of a double click, so it can't open the store. */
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
  const { code, title, shown, onShow, result } = props;
  /** When "Show code" was pressed. 0 if the code was already showing. */
  const [shownAt, setShownAt] = useState(0);
  const [peeling, setPeeling] = useState(false);
  const copiedLast = useLastCopied() === code;
  if (result?.code === code && !result.copied) return <CopyBlocked {...props} />;
  if (!shown && !copiedLast)
    return (
      <button
        type="button"
        className="show-code act"
        onClick={(e) => {
          setShownAt(e.timeStamp);
          setPeeling(motionAllowed());
          onShow();
        }}
      >
        <Lid />
        <span className="sr">Show code for {title}</span>
      </button>
    );
  return (
    <CodeLink
      {...props}
      copiedLast={copiedLast}
      shownAt={shownAt}
      peeling={peeling}
      onPeeled={() => setPeeling(false)}
    />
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

function CodeLink({
  code,
  title,
  storeName,
  cart,
  onCopy,
  copiedLast,
  shownAt,
  peeling,
  onPeeled,
}: Props & {
  copiedLast: boolean;
  shownAt: number;
  peeling: boolean;
  onPeeled: () => void;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  const lastPress = useRef(shownAt);
  const [justCopied, setJustCopied] = useState(false);
  const [heldBack, setHeldBack] = useState(false);
  // The button they pressed has become this link, so the keyboard moves with it.
  useLayoutEffect(() => {
    if (shownAt) link.current?.focus({ preventScroll: true });
  }, [shownAt]);
  useEffect(() => {
    if (!justCopied) return;
    const timer = setTimeout(() => setJustCopied(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [justCopied]);

  const copyAndOpen = (e: MouseEvent) => {
    const isDoublePress =
      e.detail > 1 || (lastPress.current > 0 && e.timeStamp - lastPress.current < DOUBLE_PRESS);
    if (lastPress.current && !copiedLast && isDoublePress) {
      lastPress.current = e.timeStamp;
      e.preventDefault();
      return;
    }
    // Nothing opens with an empty clipboard.
    if (!onCopy(code)) {
      e.preventDefault();
      return;
    }
    rememberDeparture(code);
    trackStoreLink(cart.url, code);
    setJustCopied(true);
    setHeldBack(false);
    // Asking for a tab or window of its own opens it straight away, and so does pressing again after the browser held one back.
    if (heldBack || e.button || e.altKey || isModified(e)) return;
    e.preventDefault();
    cancelOpeningCart();
    openingCart = setTimeout(() => {
      const opened = window.open(cart.url, '_blank');
      if (opened) opened.opener = null;
      else setHeldBack(true);
    }, OPEN_DELAY);
  };

  const place = cart.opens ?? cart.label;
  const tip = heldBack
    ? `Copied. Press again to open ${place}`
    : justCopied
      ? `Copied. Opening ${cart.opens ?? `your ${cart.label}`}`
      : `Copy & open ${place}`;
  return (
    <a
      className="code-link act"
      ref={link}
      href={cart.url}
      {...NEW_TAB}
      onClick={copyAndOpen}
      onAuxClick={(e) => {
        if (isMiddleClick(e)) copyAndOpen(e);
      }}
      data-took={copiedLast || undefined}
      data-now={justCopied || undefined}
      data-new={(!copiedLast && shownAt > 0) || undefined}
      data-held={heldBack || undefined}
    >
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
      <span className="code-tip" aria-hidden="true">
        {tip}
      </span>
      <span className="sr">
        {copiedLast ? 'Copied. Copy again' : 'Copy'} and open{' '}
        {cart.opens ?? `${cart.label} at ${storeName}`} in a new tab, {title}
      </span>
      {peeling && <Lid off onPeeled={onPeeled} />}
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
