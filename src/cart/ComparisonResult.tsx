/** The answer, as two totals. Taking the code is one way to end this, and keeping the price they have is another. */
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import type { ReactNode } from 'react';
import { ExternalIcon } from '@/components/OfferParts';
import { STORES } from '@/data/offers';
import { trackStoreLink } from '@/lib/events';
import type { HeadingRef } from './CartPanel';
import { compareCodes, formatMoney, type CartTotals, type Cents } from './compareCodes';

const { cart, codes } = STORES['vistaprint.com']!;
const CART_URL = cart!.url;

/** The store doesn't publish every code's terms. Some come from other coupon sites. */
const hasOutsideTerms = (code: string) => !codes.find((c) => c.code === code)?.source?.url;

export function ComparisonResult({
  totals,
  heading,
  redeem,
  onEdit,
  onStartOver,
}: {
  totals: CartTotals;
  heading: HeadingRef;
  redeem: (code: string, describe: string) => ReactNode;
  onEdit: () => void;
  onStartOver: () => void;
}) {
  const { now, code, worthIt, difference, close, losesFreeDelivery, ifFirstOrder } =
    compareCodes(totals);
  const gap = formatMoney(difference);
  const best = worthIt ? code : null;
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        {best ? `${best.code} should save you about ${gap}` : 'Keep the price you have'}
      </h2>
      <p className="lead">
        {best
          ? totals.savings
            ? 'It replaces the sale discount you have now.'
            : 'It comes out lowest of the codes we can compare.'
          : code
            ? `${code.code} would replace your sale discount and cost you about ${gap} more.`
            : 'None of the codes we can compare would lower it.'}
      </p>
      <div className="answer">
        <dl className="sums">
          <Total label="Your cart now" amount={now} best={!worthIt} />
          {code && <Total label={`With ${code.code}`} amount={code.total} best={worthIt} />}
        </dl>
        {best ? (
          redeem(best.code, `about ${gap} less`)
        ) : (
          <a
            className="btn line"
            href={CART_URL}
            target="_blank"
            rel="noopener"
            onClick={() => trackStoreLink(CART_URL)}
          >
            Open VistaPrint cart
            <ExternalIcon />
          </a>
        )}
      </div>
      <details className="limits">
        <summary>
          <Plus size={16} aria-hidden="true" />
          What could change this
        </summary>
        <ul>
          {close && <li>It’s close, so look at your total before you pay.</li>}
          {code && hasOutsideTerms(code.code) && (
            <li>This code’s amounts come from other coupon sites, not VistaPrint.</li>
          )}
          <li>The code may not cover everything in your cart.</li>
          {losesFreeDelivery && (
            <li>You’d lose free delivery, which starts at $100 after discounts.</li>
          )}
          {ifFirstOrder && (
            <li>
              First VistaPrint order? Sign in, and the first-order code would come to{' '}
              {formatMoney(ifFirstOrder.total)}, which is lower.
            </li>
          )}
          <li>Delivery and tax aren’t included.</li>
        </ul>
      </details>
      <p className="row">
        <button type="button" className="t" onClick={onEdit}>
          Edit numbers
        </button>
        <button type="button" className="t" onClick={onStartOver}>
          Start over
        </button>
      </p>
    </>
  );
}

const Total = ({ label, amount, best }: { label: string; amount: Cents; best: boolean }) => (
  <div data-best={best || undefined}>
    <dt>{label}</dt>
    <dd>
      {formatMoney(amount)}
      {best && <CheckCircle size={20} weight="fill" aria-hidden="true" />}
    </dd>
  </div>
);
