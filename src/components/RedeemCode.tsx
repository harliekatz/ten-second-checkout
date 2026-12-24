/**
 * How a code is redeemed on the store pages. The code is the button: one press copies it and goes to the store's cart in this tab, and Back returns to the same place.
 * It's an ordinary link, so opening it in a new tab still works. If the browser refuses the copy it doesn't leave: the code is selected instead, with a separate way to the cart.
 * After Back, the code they left with says so, and the next one to try stands out.
 */
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import type { MouseEvent } from 'react';
import type { Cart } from '@/data/offers';
import { useBlockedCopy, type CopyState } from '@/hooks/useCopyCode';
import { rememberDeparture, useLastCopied } from '@/hooks/useReturn';
import { trackStoreLink } from '@/lib/events';

export interface RedeemCodeProps {
  code: string;
  store: string;
  cart: Cart;
  copyState: CopyState;
  /** Copies the code. Returns whether the cart may open. */
  onRedeem: () => boolean;
  /** The separate cart link was used, after a blocked copy. */
  onOpenCart?: () => void;
  /** The discount, for a screen reader. */
  describe: string;
}

export function RedeemCode({
  code,
  store,
  cart,
  copyState,
  onRedeem,
  onOpenCart,
  describe,
}: RedeemCodeProps) {
  const blocked = copyState === 'blocked';
  const { codeRef, cartRef } = useBlockedCopy(blocked);
  const lastCopied = useLastCopied() === code;
  const press = (e: MouseEvent) => {
    if (blocked) onOpenCart?.();
    else if (!onRedeem()) {
      e.preventDefault();
      return;
    }
    rememberDeparture(code);
    trackStoreLink(cart.url);
  };
  const linkProps = {
    ref: cartRef,
    href: cart.url,
    onClick: press,
    // The middle button opens a new tab, and it copies too.
    onAuxClick: (e: MouseEvent) => {
      if (e.button === 1) press(e);
    },
  };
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
