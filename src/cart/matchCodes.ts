/**
 * Which of a store's codes suit a cart. Plain arithmetic on the stated conditions, no model.
 * One code is recommended only when the cart settles it: its conditions are met, it's verified, and what it takes off can be worked out. Otherwise the page says what's missing. How often a code is used never decides it.
 * A code that depends on who's buying is never recommended, because a cart doesn't say.
 * Codes stay covered until someone asks to see one, so the sentences here describe a code and never name it.
 */
import { formatMoney, type Cents } from '@/lib/money';

export interface CrocsCart {
  subtotal: Cents;
  onSale: 'none' | 'some' | 'all';
  /** What the full-price items come to, when only some are on sale. */
  fullPrice?: Cents;
}
export interface VistaPrintCart {
  /** Different products. 3 means three or more. */
  products: 1 | 2 | 3;
  /** Before any sale price or code. */
  subtotal: Cents;
  /** Already taken off by a sale. */
  savings?: Cents;
}
export interface SephoraCart {
  buying: 'foundation' | 'fragrance' | 'skincare' | 'other';
  /** Only when the basket was read from a picture. */
  price?: Cents;
  /** It's the only product. If not, the basket's price is the most a code could work on. */
  onlyProduct?: boolean;
}
export interface NikeCart {
  /** How many items have the label the 25% code depends on. */
  labeled: 'all' | 'some' | 'none';
  subtotal?: Cents;
}
export interface SubtotalCart {
  subtotal: Cents;
}

export interface CartItem {
  name: string;
  price: Cents;
}

interface Carts {
  'vistaprint.com': VistaPrintCart;
  'crocs.com': CrocsCart;
  'sephora.com': SephoraCart;
  'nike.com': NikeCart;
  'doordash.com': SubtotalCart;
  'adidas.com': SubtotalCart;
}
export type StoreWithCart = keyof Carts;
/** A cart from one store. The products are included when a picture showed all of them. */
export type StoreCart = {
  [S in StoreWithCart]: { store: S; items?: CartItem[] } & Carts[S];
}[StoreWithCart];
/** What a picture showed when it didn't show everything. */
export type PartialCart = Partial<
  VistaPrintCart & CrocsCart & SephoraCart & NikeCart & SubtotalCart
>;

/** best: recommended. fits: its conditions are met. maybe: depends on something the cart can't say. no: a condition isn't met. */
export type Fit = 'best' | 'fits' | 'maybe' | 'no';
export interface CodeFit {
  fit: Fit;
  /** What it takes off this cart, when that can be worked out. */
  off?: Cents;
  /** What else to know. Often empty. */
  note: string;
}
export interface Match {
  best: string | null;
  codes: Record<string, CodeFit>;
  /** Why nothing is recommended, and what to try. */
  title?: string;
  advice?: string;
}

/** What the cart costs before a code. */
export const cartTotal = (cart: StoreCart): Cents | undefined => {
  switch (cart.store) {
    case 'vistaprint.com':
      return cart.subtotal - (cart.savings ?? 0);
    case 'sephora.com':
      return cart.price;
    default:
      return cart.subtotal;
  }
};

const ORDER: Fit[] = ['best', 'fits', 'maybe', 'no'];
/** The codes in the order this cart should try them. */
export const rankCodes = ({ codes }: Match) =>
  Object.keys(codes).sort((a, b) => {
    const [x, y] = [codes[a], codes[b]];
    return ORDER.indexOf(x.fit) - ORDER.indexOf(y.fit) || (y.off ?? 0) - (x.off ?? 0);
  });

const NO_PICK = 'We can’t pick one for you';

const fits = (off?: Cents, note = ''): CodeFit => ({ fit: 'fits', off, note });
const best = (off: Cents, note = ''): CodeFit => ({ fit: 'best', off, note });
const maybe = (note: string, off?: Cents): CodeFit => ({ fit: 'maybe', off, note });
const no = (note: string): CodeFit => ({ fit: 'no', note });
const maybeOff = (off: Cents, condition: string) =>
  maybe(`About ${formatMoney(off)} off, if ${condition}`, off);
const share = (total: Cents, percent: number) => Math.round((total * percent) / 100);

/** Meets the minimum, or says how far away it is. */
const withMinimum = (subtotal: Cents, minimum: Cents, cart: string, met: CodeFit) =>
  subtotal < minimum ? no(`Your ${cart} needs ${formatMoney(minimum - subtotal)} more`) : met;

const biggest = (codes: Record<string, CodeFit>, fit: Fit) =>
  Object.entries(codes)
    .filter(([, c]) => c.fit === fit && c.off)
    .sort((a, b) => b[1].off! - a[1].off!)[0] as [string, CodeFit] | undefined;

/** Crocs doesn't say whether sale items count toward a minimum. */
function matchCrocs({ subtotal, onSale, fullPrice = 0 }: CrocsCart): Match {
  const atFullPrice =
    onSale === 'none' ? subtotal : onSale === 'all' ? 0 : Math.min(fullPrice, subtotal);
  const storewide = (minimum: Cents, off: Cents) =>
    withMinimum(
      subtotal,
      minimum,
      'cart',
      atFullPrice >= minimum
        ? fits(off)
        : maybe(`${formatMoney(off)} off, if Crocs counts your sale items`, off),
    );
  const percentage: CodeFit = atFullPrice
    ? fits(share(atFullPrice, 20), onSale === 'some' ? 'On your full-price items' : '')
    : no('Your cart is all on sale');
  // On a tie the first one wins, because its last success is more recent.
  const byCart: Record<string, CodeFit> = {
    VISA15: storewide(75_00, 15_00),
    SUNNYDEAL20: storewide(100_00, 20_00),
    COZY20: percentage,
  };
  const meetsClubMinimum = subtotal >= 60_00;
  const codes: Match['codes'] = {
    COZY20: percentage,
    ...byCart,
    // These depend on who's buying or on one kind of product, so they never change the recommendation.
    CLUB10: withMinimum(subtotal, 60_00, 'cart', maybeOff(10_00, 'you’re a Crocs Club member')),
    NEWSTEP15: maybeOff(share(subtotal, 15), 'it’s your first order'),
    CHARM5: withMinimum(subtotal, 20_00, 'cart', maybe('Only for Jibbitz charms')),
    TINY15: maybe('Only for kids’ styles'),
  };
  const sure = biggest(byCart, 'fits');
  const open = biggest(byCart, 'maybe');
  if (sure && (!open || open[1].off! <= sure[1].off!)) {
    codes[sure[0]] = { ...sure[1], fit: 'best' };
    return { best: sure[0], codes };
  }
  const describe: Record<string, string> = {
    VISA15: 'the $15 code',
    SUNNYDEAL20: 'the $20 code',
    COZY20: 'the 20% code',
  };
  if (open)
    return {
      best: null,
      codes,
      title: NO_PICK,
      advice: `Crocs doesn’t say if sale items count toward a minimum. ${
        sure
          ? `Try ${describe[open[0]]} first. If nothing comes off, use ${describe[sure[0]]}.`
          : `If ${describe[open[0]]} takes nothing off, keep your sale price.`
      }`,
    };
  if (meetsClubMinimum)
    return {
      best: null,
      codes,
      title: NO_PICK,
      advice: 'If you’re a Crocs Club member, the member code takes off $10.',
    };
  return {
    best: null,
    codes,
    title: 'None of these fits your cart',
    advice:
      onSale === 'all'
        ? 'Your sale price may be the best one available.'
        : 'You can check out without a code.',
  };
}

/** VistaPrint's percentages stop here. */
const MOST_OFF: Cents = 100_00;
/** Judged after discounts, so a code can take it away. */
const FREE_DELIVERY_FROM: Cents = 100_00;
/** Part of a cent goes to the shopper: 15% off $16.29 is $13.84, as VistaPrint's own cart charged it. */
const percentOff = (total: Cents, percent: number) =>
  Math.min(Math.ceil((total * percent) / 100), MOST_OFF);
const PERCENT_BY_PRODUCTS = { 1: 15, 2: 20, 3: 25 };
const stepOff = (subtotal: Cents) =>
  subtotal >= 250_00 ? 55_00 : subtotal >= 150_00 ? 30_00 : 15_00;

/** VistaPrint applies a code to the full price and drops any sale discount, so a code that works can still cost more. */
function matchVistaPrint({ products, subtotal, savings = 0 }: VistaPrintCart): Match {
  const now = subtotal - savings;
  const replacingSale = (off: Cents): CodeFit => {
    const total = subtotal - off;
    const gain = now - total;
    if (gain < 0)
      return {
        ...no(`Would cost ${formatMoney(-gain)} more than your sale price`),
        off: gain,
      };
    if (gain === 0) return { ...no('Wouldn’t lower your total'), off: 0 };
    const losesDelivery = now >= FREE_DELIVERY_FROM && total < FREE_DELIVERY_FROM;
    return fits(gain, losesDelivery ? 'Delivery is no longer free' : '');
  };
  const from = (minimum: Cents, met: CodeFit) =>
    subtotal < minimum ? no(`Your order is under ${formatMoney(minimum)}`) : met;
  const onlyIf = (condition: string, code: CodeFit) =>
    code.fit === 'fits' ? maybeOff(code.off!, condition) : code;

  const unverified = replacingSale(Math.min(share(subtotal, 20), MOST_OFF));
  const codes: Match['codes'] = {
    AFFBMSM: replacingSale(percentOff(subtotal, PERCENT_BY_PRODUCTS[products])),
    SAVEBIG: from(100_00, onlyIf('you’re a member', replacingSale(stepOff(subtotal)))),
    NEW20: onlyIf('it’s your first order', replacingSale(percentOff(subtotal, 20))),
    // Used, but never verified, so it can't be the recommendation.
    OFR20:
      unverified.fit === 'fits'
        ? maybe(`About ${formatMoney(unverified.off!)} off`, unverified.off)
        : unverified,
    NEXT25: from(75_00, onlyIf('you’re a member', replacingSale(25_00))),
  };
  const uncertain = biggest(codes, 'maybe');
  // These two depend on what's being bought, and the cart only says how much of it there is.
  codes.HOLIDAY50 = maybe('Only for holiday cards and calendars');
  codes.foryou = from(120_00, maybe('Only for select products, and they aren’t listed'));

  if (codes.AFFBMSM.fit === 'fits') {
    codes.AFFBMSM = { ...codes.AFFBMSM, fit: 'best' };
    return { best: 'AFFBMSM', codes };
  }
  if (uncertain) {
    const off = formatMoney(uncertain[1].off!);
    const could: Record<string, string> = {
      SAVEBIG: `If you’re a member, the $55 code takes off ${off}.`,
      NEXT25: `If you’re a member, the $25 code takes off ${off}.`,
      NEW20: `If it’s your first order, the first order code takes off ${off}.`,
      OFR20: `The 20% code could take off ${off}.`,
    };
    return {
      best: null,
      codes,
      title: NO_PICK,
      advice: `${could[uncertain[0]]} If your total goes up, ${savings ? 'keep your sale price' : 'take it off'}.`,
    };
  }
  return savings
    ? {
        best: null,
        codes,
        title: 'Keep your sale price',
        advice: 'The codes that fit your cart would cost you more. Check out without one.',
      }
    : {
        best: null,
        codes,
        title: 'None of these lowers your total',
        advice: 'You can check out without a code.',
      };
}

/** The label is the 25% code's whole condition, so it's the only thing worth asking about. */
function matchNike({ labeled, subtotal }: NikeCart): Match {
  const off = (percent: number) => (subtotal === undefined ? undefined : share(subtotal, percent));
  const ifTrue = (percent: number, condition: string) => {
    const amount = off(percent);
    return amount === undefined
      ? maybe(`${percent}% off, if ${condition}`)
      : maybeOff(amount, condition);
  };
  const quarter = off(25);
  const codes: Match['codes'] = {
    FINISH: {
      all: {
        fit: 'best' as const,
        off: quarter,
        note: quarter ? '' : 'Covers everything with the label',
      },
      some: fits(undefined, 'On the labeled items only'),
      none: no('Nothing in your bag has the label'),
    }[labeled],
    CREW20: ifTrue(20, 'you’re a Nike member'),
    STARTER15: ifTrue(15, 'it’s your first order'),
    MILES25: withMinimum(subtotal ?? Infinity, 125_00, 'bag', maybe('Only for running shoes')),
    FLEECE20: maybe('Only for jackets and fleece'),
    LITTLE10: maybe('Only for kids’ shoes'),
  };
  if (labeled === 'all') return { best: 'FINISH', codes };
  const member = `If you’re a Nike member, the member code takes off ${
    subtotal === undefined ? '20%' : `about ${formatMoney(off(20)!)}`
  }.`;
  if (labeled === 'none') return { best: null, codes, title: NO_PICK, advice: member };
  const atMost = quarter ? `, so less than ${formatMoney(quarter)}` : '';
  return {
    best: null,
    codes,
    title: 'The 25% code covers part of your bag',
    advice: `It takes 25% off the labeled items${atMost}. ${member}`,
  };
}

function matchSephora({ buying, price, onlyProduct }: SephoraCart): Match {
  const off = (percent: number) => (price === undefined ? undefined : share(price, percent));
  const FIRST_ORDER = 'If it’s your first order, the first order code takes off 10%.';
  const codes: Match['codes'] = {
    GRK4DB3K: no('Only for foundation'),
    GLOW15: no('Only for skincare'),
    HELLOBI10: maybe(
      `${price === undefined ? '10%' : `About ${formatMoney(off(10)!)}`} off, if it’s your first order`,
    ),
    MINI5: withMinimum(price ?? Infinity, 25_00, 'basket', maybe('Only for minis')),
    GIFTNOW: maybe('If you choose Same-Day or Fast Delivery'),
    SAVESCENTS: no('Only for full-size fragrance'),
  };
  const fifth = off(20);
  switch (buying) {
    case 'foundation':
      // Sephora chooses which accounts it works for, and a basket doesn't say.
      codes.GRK4DB3K = maybe(
        `${fifth ? `${onlyProduct ? 'About' : 'Up to'} ${formatMoney(fifth)} off, if` : 'If'} Sephora picked your account`,
        onlyProduct ? fifth : undefined,
      );
      return {
        best: null,
        codes,
        title: 'One code covers foundation',
        advice: `The foundation code works if Sephora picked your account. ${FIRST_ORDER}`,
      };
    case 'fragrance':
      codes.SAVESCENTS = maybe(
        fifth
          ? `Would take off ${onlyProduct ? '' : 'up to '}${formatMoney(fifth)}`
          : 'Covers fragrance',
        // Enough to list it above the codes that don't cover it.
        fifth ?? 1,
      );
      return { best: null, codes, title: 'One code covers fragrance', advice: FIRST_ORDER };
    case 'skincare':
      if (price !== undefined && price < 50_00) {
        codes.GLOW15 = withMinimum(price, 50_00, 'basket', codes.GLOW15);
        return { best: null, codes, title: NO_PICK, advice: FIRST_ORDER };
      }
      if (price !== undefined && onlyProduct) {
        codes.GLOW15 = best(off(15)!);
        return { best: 'GLOW15', codes };
      }
      codes.GLOW15 = maybe(
        price === undefined ? 'If your basket is $50 or more' : 'On the skincare in your basket',
        1,
      );
      return { best: null, codes, title: 'One code covers skincare', advice: FIRST_ORDER };
    case 'other':
      return {
        best: null,
        codes,
        title: NO_PICK,
        advice: `${FIRST_ORDER} The free shipping code covers Same-Day or Fast Delivery.`,
      };
  }
}

/** Only the $10 code can be settled by a cart, because its one limit is on the subtotal. */
function matchDoorDash({ subtotal }: SubtotalCart): Match {
  const off = (percent: number) => share(subtotal, percent);
  const codes: Match['codes'] = {
    HAIR10: withMinimum(subtotal, 40_00, 'cart', best(10_00)),
    PATRIANA40NEW: maybeOff(off(40), 'you’re new to DoorDash'),
    YOURDP30: maybeOff(off(30), 'your account qualifies'),
    PASS15: maybeOff(off(15), 'you’re a DashPass member'),
    MIDDAY7: withMinimum(subtotal, 25_00, 'cart', maybe('Only for lunch orders')),
    PANTRY20: withMinimum(subtotal, 50_00, 'cart', maybe('Only for groceries')),
  };
  if (codes.HAIR10.fit === 'best') return { best: 'HAIR10', codes };
  return {
    best: null,
    codes,
    title: NO_PICK,
    advice: `If you’re new to DoorDash, the 40% code takes off about ${formatMoney(off(40))}.`,
  };
}

/** The code with steps is the one a bag's total can settle. */
function matchAdidas({ subtotal }: SubtotalCart): Match {
  const off = (percent: number) => share(subtotal, percent);
  const only = (what: string, minimum = 0) =>
    withMinimum(subtotal, minimum, 'bag', maybe(`Only for ${what}`));
  const codes: Match['codes'] = {
    STEP50: withMinimum(subtotal, 100_00, 'bag', best(subtotal >= 175_00 ? 50_00 : 25_00)),
    ADICLUB20: maybeOff(off(20), 'you’re an adiClub member'),
    HELLO15: maybeOff(off(15), 'it’s your first order'),
    WINTER30: only('sale styles'),
    STRIDE20: only('running shoes', 80_00),
    PITCH15: only('soccer cleats and jerseys'),
    MINI10: only('kids’ shoes', 50_00),
    SHIPFREE50: withMinimum(subtotal, 50_00, 'bag', fits()),
    ORIGINAL10: only('Samba, Gazelle and Spezial'),
    LOUNGE40: only('hoodies and sweatpants'),
    INAPP15: maybe('Only for orders in the app'),
  };
  if (codes.STEP50.fit === 'best') return { best: 'STEP50', codes };
  return {
    best: null,
    codes,
    title: NO_PICK,
    advice: `If you’re an adiClub member, the member code takes off about ${formatMoney(off(20))}.`,
  };
}

export function matchCodes(cart: StoreCart): Match {
  switch (cart.store) {
    case 'vistaprint.com':
      return matchVistaPrint(cart);
    case 'crocs.com':
      return matchCrocs(cart);
    case 'sephora.com':
      return matchSephora(cart);
    case 'nike.com':
      return matchNike(cart);
    case 'doordash.com':
      return matchDoorDash(cart);
    case 'adidas.com':
      return matchAdidas(cart);
  }
}
