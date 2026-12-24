/**
 * One code on a thin strip, for the homepage's list. The whole strip copies, because the code's own button is stretched over it. The logo still goes to the store's page.
 * Copying never leaves the page. The way to the cart then takes the place of the line about who confirmed it, so nothing moves.
 */
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Copy } from '@phosphor-icons/react/dist/csr/Copy';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { useLayoutEffect, useRef } from 'react';
import type { FeaturedCode } from '@/data/offers';
import { useBlockedCopy, type CopyState } from '@/hooks/useCopyCode';
import { trackStoreLink } from '@/lib/events';
import { Link, routes } from '@/lib/router';
import { ExternalIcon, Tags } from './OfferParts';
import { StoreLogo } from './StoreLogo';

/** The cart link ignores a press in its first moments, so a double tap can't send anyone off. */
const DOUBLE_TAP_MS = 500;

export const StripLogo = ({ offer, scale }: { offer: FeaturedCode; scale: number }) => (
  <div className="strip-logo">
    <Link to={routes.store(offer.domain)} aria-label={`All ${offer.store} codes`}>
      <StoreLogo name={offer.store} domain={offer.domain} scale={scale} eager />
    </Link>
  </div>
);

export function CopyStrip({
  offer,
  copyState,
  onCopy,
}: {
  offer: FeaturedCode;
  copyState: CopyState;
  onCopy: () => void;
}) {
  const { code, cart, store } = offer;
  const settled = copyState !== 'idle';
  const blocked = copyState === 'blocked';
  const { codeRef, cartRef } = useBlockedCopy(blocked);
  const settledAt = useRef(0);
  useLayoutEffect(() => {
    if (settled) settledAt.current = performance.now();
  }, [settled]);
  return (
    <li>
      <div className="strip" data-copy={settled ? copyState : undefined}>
        <StripLogo offer={offer} scale={0.78} />
        <div className="strip-off">
          <div className="strip-top">
            <h3>{offer.amount}</h3>
            <Tags list={offer.tags} />
          </div>
          {settled ? (
            <p>
              {blocked ? <b data-bad="">Copy blocked</b> : <b>Copied</b>}{' '}
              <a
                className="open-cart"
                ref={cartRef}
                href={cart.url}
                target="_blank"
                rel="noopener"
                onClick={(e) => {
                  if (performance.now() - settledAt.current < DOUBLE_TAP_MS) e.preventDefault();
                  else trackStoreLink(cart.url);
                }}
              >
                <span>
                  Open {store} {cart.label}
                </span>
                <ExternalIcon />
              </a>
            </p>
          ) : (
            <p>
              <SealCheck size={16} weight="fill" aria-hidden="true" />
              <b>Confirmed {offer.confirmed}</b> <span>Used {offer.uses} times</span>
            </p>
          )}
        </div>
        {blocked ? (
          <div className="code">
            <b ref={codeRef}>{code}</b>
          </div>
        ) : (
          <button type="button" className="code act" onClick={onCopy}>
            <b>{code}</b>
            {copyState === 'copied' ? (
              <CheckCircle size={18} weight="fill" aria-hidden="true" />
            ) : (
              <Copy size={17} weight="bold" aria-hidden="true" />
            )}
            <span className="sr">
              {copyState === 'copied' ? ' Copied' : ' Copy code'}, {offer.amount} {offer.scope} at{' '}
              {store}
            </span>
          </button>
        )}
      </div>
    </li>
  );
}
