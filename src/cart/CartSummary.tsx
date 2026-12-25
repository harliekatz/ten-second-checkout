import { useEffect, useRef } from 'react';
import { revealIfAway } from '@/lib/focus';
import { formatExact } from '@/lib/money';
import { cartTotal, type Match, type StoreCart } from './matchCodes';

/** A cart once it's in: what they gave, what the recommended code takes off, and what's left. Nothing is estimated unless one code is recommended. */
export function CartSummary({
  name,
  label,
  cart,
  match,
  takeFocus,
  onEdit,
  onRemove,
}: {
  name: string;
  /** Cart, bag or basket. */
  label: string;
  cart: StoreCart;
  match: Match;
  /** False when the page opens with an answer already on it. */
  takeFocus: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!takeFocus) return;
    heading.current?.focus({ preventScroll: true });
    revealIfAway(heading.current, 'center');
  }, [match, takeFocus]);
  const now = cartTotal(cart);
  const off = match.best ? match.codes[match.best].off : undefined;
  return (
    <section className="cart-summary" aria-label="Codes for my cart">
      <div>
        <div>
          <h2 ref={heading} tabIndex={-1}>
            Your {name} {label}
          </h2>
          {cart.items && (
            <ul>
              {cart.items.map((item, i) => (
                <li key={i}>
                  <span>{item.name}</span>
                  <span>{formatExact(item.price)}</span>
                </li>
              ))}
            </ul>
          )}
          {!match.best && (
            <p className="cart-advice">
              <b>{match.title}.</b> {match.advice}
            </p>
          )}
        </div>
        {now !== undefined && (
          <dl>
            <div>
              <dt>Current subtotal</dt>
              <dd>{formatExact(now)}</dd>
            </div>
            {off !== undefined && (
              <>
                <div data-off="">
                  <dt>Estimated savings</dt>
                  <dd>−{formatExact(off)}</dd>
                </div>
                <div data-sum="">
                  <dt>Estimated total</dt>
                  <dd>{formatExact(now - off)}</dd>
                </div>
              </>
            )}
          </dl>
        )}
        <p className="cart-actions">
          <button type="button" className="t" onClick={onEdit}>
            Edit {label}
          </button>
          <button type="button" className="t" onClick={onRemove}>
            Remove
          </button>
        </p>
      </div>
    </section>
  );
}
