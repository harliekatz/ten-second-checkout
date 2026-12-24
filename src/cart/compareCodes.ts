/**
 * Works out which VistaPrint code leaves the lowest total, or that keeping the sale price does.
 * Plain arithmetic on the terms in offers.json. All money is in whole cents.
 *
 * VistaPrint applies a code to the full price and drops any sale discount, so a code that works can still cost more.
 */
import raw from '@/data/offers.json';

export type Cents = number;

export interface CartTotals {
  /** Different products. 3 means three or more. */
  products: 1 | 2 | 3;
  /** Before any sale price or code. */
  subtotal: Cents;
  /** Already taken off by a sale. */
  savings?: Cents;
}

type Benefit =
  | { kind: 'percent'; pct: number; cap?: Cents }
  | { kind: 'byItems'; steps: { items: number; pct: number }[]; cap?: Cents }
  | { kind: 'bySpend'; steps: { spend: Cents; off: Cents }[] };
type Rule = { k: 'firstOrder' } | { k: 'minSpend'; cents: Cents };

interface Terms {
  code: string;
  benefit: Benefit;
  rules: Rule[];
}

const TERMS = raw.comparison.offers as unknown as Terms[];
const isFirstOrderOnly = (t: Terms) => t.rules.some((r) => r.k === 'firstOrder');

/** VistaPrint's free delivery is judged after discounts, so a code can take it away. */
const FREE_DELIVERY_FROM: Cents = 100_00;
/** A difference smaller than this is called close, and isn't worth raising on its own. */
const SMALL_DIFFERENCE: Cents = 2_00;

/** Part of a cent goes to the shopper: 15% off $16.29 is $13.84, as VistaPrint's own cart charged it. */
const percentOff = (total: Cents, pct: number, cap = Infinity) =>
  Math.min(Math.ceil((total * pct) / 100), cap);

function amountOff({ benefit }: Terms, { subtotal, products }: CartTotals): Cents {
  switch (benefit.kind) {
    case 'percent':
      return percentOff(subtotal, benefit.pct, benefit.cap);
    case 'byItems': {
      const step = benefit.steps.findLast((s) => products >= s.items);
      return step ? percentOff(subtotal, step.pct, benefit.cap) : 0;
    }
    case 'bySpend':
      return benefit.steps.findLast((s) => subtotal >= s.spend)?.off ?? 0;
  }
}

export interface Priced {
  code: string;
  total: Cents;
}

export interface Comparison {
  now: Cents;
  /** The best code this cart qualifies for. */
  code: Priced | null;
  /** Whether that code beats the price they already have. */
  worthIt: boolean;
  difference: Cents;
  close: boolean;
  losesFreeDelivery: boolean;
  /** Said, not asked: a first-order code that would do better still. */
  ifFirstOrder: Priced | null;
}

export function compareCodes(cart: CartTotals): Comparison {
  const now = Math.max(0, cart.subtotal - (cart.savings ?? 0));
  const price = (t: Terms): Priced => ({ code: t.code, total: cart.subtotal - amountOff(t, cart) });
  const [code = null] = TERMS.filter(
    (t) =>
      !isFirstOrderOnly(t) && t.rules.every((r) => r.k !== 'minSpend' || cart.subtotal >= r.cents),
  )
    // On a tie, the code with fewer conditions.
    .sort((a, b) => price(a).total - price(b).total || a.rules.length - b.rules.length)
    .map(price);
  const worthIt = !!code && code.total < now;
  const best = worthIt ? code.total : now;
  const difference = code ? Math.abs(now - code.total) : 0;
  const firstOrder = TERMS.filter(isFirstOrderOnly).map(price)[0];
  return {
    now,
    code,
    worthIt,
    difference,
    close: !!code && difference < SMALL_DIFFERENCE,
    losesFreeDelivery: worthIt && now >= FREE_DELIVERY_FROM && best < FREE_DELIVERY_FROM,
    ifFirstOrder: firstOrder && best - firstOrder.total >= SMALL_DIFFERENCE ? firstOrder : null,
  };
}

export const formatMoney = (cents: Cents) => {
  const amount = Math.abs(cents) / 100;
  const text = amount.toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${cents < 0 ? '-$' : '$'}${text}`;
};
