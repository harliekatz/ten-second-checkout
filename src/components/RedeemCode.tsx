/**
 * How a code is redeemed on the store pages. The code is the button: one press copies it and goes to the store's cart in this tab, and Back returns to the same place.
 * It's an ordinary link, so opening it in a new tab still works. If the browser refuses the copy it doesn't leave: the code is selected instead, with a separate way to the cart.
 * After Back, the code they left with says so, and the next one to try stands out.
 */
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { Handbag } from '@phosphor-icons/react/dist/csr/Handbag';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import type { MouseEvent } from 'react';
import type { Cart, FeaturedCode } from '@/data/offers';
import { useBlockedCopy, type CopyState } from '@/hooks/useCopyCode';
import { rememberDeparture, useLastCopied } from '@/hooks/useReturn';
import { trackStoreLink } from '@/lib/events';
import { StripLogo } from './CopyStrip';
import { Tags } from './OfferParts';

interface Redeem {
  code: string;
  store: string;
  cart: Cart;
  copyState: CopyState;
  /** Copies the code. Returns whether the cart may open. */
  onRedeem: () => boolean;
  /** The separate cart link was used, after a blocked copy. */
  onOpenCart?: () => void;
}

function useRedeem({ code, cart, copyState, onRedeem, onOpenCart }: Redeem) {
  const blocked = copyState === 'blocked';
  const { codeRef, cartRef } = useBlockedCopy(blocked);
  const press = (e: MouseEvent) => {
    if (blocked) onOpenCart?.();
    else if (!onRedeem()) {
      e.preventDefault();
      return;
    }
    rememberDeparture(code);
    trackStoreLink(cart.url);
  };
  return {
    codeRef,
    blocked,
    lastCopied: useLastCopied() === code,
    linkProps: {
      ref: cartRef,
      href: cart.url,
      onClick: press,
      // The middle button opens a new tab, and it copies too.
      onAuxClick: (e: MouseEvent) => {
        if (e.button === 1) press(e);
      },
    },
  };
}

export function RedeemCode({ describe, ...redeem }: Redeem & { describe: string }) {
  const { code, store, cart, copyState } = redeem;
  const { codeRef, blocked, lastCopied, linkProps } = useRedeem(redeem);
  const cartName = (
    <>
      <i>{store} </i>
      {cart.label}
    </>
  );
  return (
    <div
      className="take"
      data-redeem=""
      data-copy={copyState === 'idle' ? undefined : copyState}
      data-last={lastCopied || undefined}
    >
      {blocked ? (
        <>
          <div className="code">
            <b ref={codeRef}>{code}</b>
            <small>
              <WarningCircle size={16} weight="fill" aria-hidden="true" />
              Copy blocked
            </small>
          </div>
          <a className="btn cart" {...linkProps}>
            <span>Open {cartName}</span>
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </a>
        </>
      ) : (
        <a className="code act" {...linkProps}>
          <b>{code}</b>
          <small>
            {lastCopied ? (
              <>
                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                <span>Last copied, open again</span>
              </>
            ) : (
              <>
                <span>Copy & open {cartName}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </>
            )}
          </small>
          <span className="sr">, {describe}</span>
        </a>
      )}
    </div>
  );
}

/** A code from another store, on a thin strip. The whole strip redeems it, and its two icons say so. */
export function RedeemStrip({
  offer,
  ...state
}: Pick<Redeem, 'copyState' | 'onRedeem'> & { offer: FeaturedCode }) {
  const { code, store, cart } = offer;
  const { codeRef, blocked, lastCopied, linkProps } = useRedeem({ code, store, cart, ...state });
  const copied = state.copyState === 'copied' || lastCopied;
  return (
    <li>
      <div
        className="strip"
        data-redeem=""
        data-copy={state.copyState === 'idle' ? undefined : state.copyState}
        data-small=""
      >
        <StripLogo offer={offer} scale={0.6} />
        <div className="strip-off">
          <div className="strip-top">
            <h3>{offer.amount}</h3>
            <Tags list={offer.tags} />
          </div>
          {blocked && (
            <p>
              <a className="open-cart" {...linkProps}>
                Open<span className="sr"> {store}</span> {cart.label}
              </a>
            </p>
          )}
        </div>
        {blocked ? (
          <div className="code">
            <b ref={codeRef}>{code}</b>
          </div>
        ) : (
          <a className="code act" {...linkProps}>
            <b>{code}</b>
            <span className="two">
              {copied ? (
                <CheckCircle size={17} weight="fill" aria-hidden="true" />
              ) : (
                <Copy size={17} weight="bold" aria-hidden="true" />
              )}
              <Handbag size={17} weight="bold" aria-hidden="true" />
            </span>
            <span className="sr">
              . Copy and open {store} {cart.label}, {offer.amount} {offer.scope} at {store}
            </span>
          </a>
        )}
      </div>
    </li>
  );
}
