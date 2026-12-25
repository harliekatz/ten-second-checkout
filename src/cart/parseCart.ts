/**
 * From the words in a picture of a cart to the few facts a store's codes depend on. Plain rules on where the words are, no model.
 * It works from the order summary, because a store's own numbers have to add up, and that's how a misread one is caught. Anything it can't tell is left out, and the page asks for that one thing instead.
 */
import type { Cents } from '@/lib/money';
import type { CartItem, PartialCart, StoreCart } from './matchCodes';
import type { Word } from './readPicture';

export interface ParsedCart {
  /** Before shipping, tax and any savings. */
  subtotal?: Cents;
  savings?: Cents;
  total?: Cents;
  /** Different products. Only when their prices add up to the cart, so a product scrolled out of the picture is noticed. */
  products?: number;
  /** The one percentage the savings come from. */
  percentOff?: number;
  /** The store's numbers agree with each other, or there was only one and it was clear. */
  consistent: boolean;
  /** Each product with its price. Only when they come to exactly what the cart does and every one has a name. */
  items?: CartItem[];
  /** The words around each product's price. */
  productWords: string;
  /** A promo code is already on it, so the numbers aren't the cart's own. */
  hasCode: boolean;
  /** Another store this looks like. */
  otherStore?: string;
}

interface Row {
  middle: number;
  words: Word[];
}
interface LabeledAmount {
  amount: Cents;
  confidence: number;
  left: number;
  middle: number;
}

const PRICE = /^[-−–(]*\$\d{1,3}(,?\d{3})*(\.\d{2})?\)?$/;
/** Tesseract often reads a crossed-out "$37.49" as "$3749", and that's worse than nothing. */
const LOST_ITS_POINT = /\$\d{4,}$/;
const isPrice = ({ text, confidence }: Word) =>
  PRICE.test(text) && !LOST_ITS_POINT.test(text.replace(/\)$/, '')) && confidence >= 45;
const toCents = (text: string): Cents => Math.round(Number(text.replace(/[^\d.]/g, '')) * 100);
/** Prices can be a cent or two apart after rounding. */
const isSameAmount = (a: Cents, b: Cents) => Math.abs(a - b) <= 2;

const middleOf = (word: Word) => (word.top + word.bottom) / 2;
const heightOf = (word: Word) => word.bottom - word.top;
const textOf = (words: Word[]) => words.map((w) => w.text).join(' ');

/** DoorDash is first, because an order there can name one of the others. */
const STORE_NAMES: [domain: string, name: RegExp][] = [
  ['doordash.com', /door\s?dash|dash\s?pass|\bdasher\b/i],
  ['nike.com', /\bnike/i],
  ['adidas.com', /\badidas|adiclub/i],
  ['vistaprint.com', /vista\s?print/i],
  ['sephora.com', /sephora|beauty insider/i],
  ['crocs.com', /\bcrocs|jibbitz/i],
];

/** The store a picture of a cart is from, if its name is in it. */
export const findStore = (words: Word[]) => {
  const text = textOf(words);
  return STORE_NAMES.find(([, name]) => name.test(text))?.[0];
};

/** Words at about the same height, read left to right. */
function toRows(words: Word[]): Row[] {
  const rows: Row[] = [];
  for (const word of words.toSorted((a, b) => middleOf(a) - middleOf(b))) {
    const middle = middleOf(word);
    const row = rows.findLast(
      (r) => Math.abs(r.middle - middle) < Math.max(4, heightOf(word) * 0.55),
    );
    if (row) row.words.push(word);
    else rows.push({ middle, words: [word] });
  }
  for (const row of rows) row.words.sort((a, b) => a.left - b.left);
  return rows;
}

/** The first price after a label on the same line. */
function findAmounts(rows: Row[], label: RegExp, notAfter?: RegExp): LabeledAmount[] {
  return rows.flatMap(({ middle, words }) =>
    words.flatMap((word, i) => {
      if (!label.test(word.text)) return [];
      if (notAfter?.test(words[i - 1]?.text ?? '')) return [];
      const price = words.slice(i + 1).find(isPrice);
      if (!price) return [];
      return {
        amount: toCents(price.text),
        confidence: Math.min(word.confidence, price.confidence),
        left: word.left,
        middle,
      };
    }),
  );
}

/** Which `count` of these prices come to exactly this much. A crossed-out price beside the real one is then no trouble. */
function pricesThatAddUp(prices: Word[], count: number, sum: Cents): Word[] | null {
  if (count === 0) return isSameAmount(sum, 0) ? [] : null;
  if (prices.length > 16) return null;
  for (const [i, price] of prices.entries()) {
    const amount = toCents(price.text);
    if (amount > sum + 2) continue;
    const others = pricesThatAddUp(prices.slice(i + 1), count - 1, sum - amount);
    if (others) return [price, ...others];
  }
  return null;
}

const HAS_A_WORD = /\p{L}{3}/u;
/** Lines near a price that aren't the product's name. */
const NOT_A_NAME =
  /^(qty|quantity|item|size|color|colour|price|total|edit|remove|save|you saved?\b|selected\b|move|in stock|\$|\d)/i;
const looksLikeName = (text: string) => HAS_A_WORD.test(text) && !NOT_A_NAME.test(text);

const findItemTotal = ({ words }: Row) =>
  words.find((w, i) => /^item$/i.test(w.text) && /^total$/i.test(words[i + 1]?.text ?? ''));
const CART_HEADING = /^\W*(my |your |shopping )?(cart|bag|basket)\b/i;
const isClear = (word: Word) => word.confidence > 60;

/**
 * VistaPrint puts a product's price on a line of its own, "Item total", far under its name. The name is then the first line that starts where that label does, below the cart's heading or the product before it.
 * null: the price isn't on such a line. '': it is, and the name isn't in the picture.
 */
function nameAboveItemTotal(price: Word, rows: Row[]): string | null {
  const priceRow = rows.findIndex((r) => r.words.includes(price));
  const label = priceRow < 0 ? undefined : findItemTotal(rows[priceRow]);
  if (!label) return null;
  const above = rows.slice(0, priceRow);
  const start = above.findLastIndex(
    (r) => findItemTotal(r) || CART_HEADING.test(textOf(r.words.filter(isClear))),
  );
  if (start < 0) return '';
  for (const row of above.slice(start + 1)) {
    const words = row.words.filter(isClear);
    const first = words.findIndex((w) => Math.abs(w.left - label.left) < heightOf(label) * 0.6);
    if (first < 0) continue;
    // Anything after a wide gap is a button at the other side, such as Remove.
    const end = words.findIndex(
      (w, i) => i > first && w.left - words[i - 1].right > heightOf(w) * 1.5,
    );
    const name = textOf(words.slice(first, end < 0 ? undefined : end));
    if (looksLikeName(name)) return name;
  }
  return '';
}

/** A product's name is the nearest line of words to its price, level with it or just above or below. */
function nameNear(price: Word, rows: Row[]): string {
  const middle = middleOf(price);
  const reach = Math.max(12, heightOf(price)) * 3;
  const distance = (row: { middle: number }) => Math.abs(row.middle - middle);
  const [nearest] = rows
    .map((row) => ({
      middle: row.middle,
      name: textOf(row.words.filter((w) => w.left < price.left)).replace(
        /^[^\p{L}\d]+|[^\p{L}\d)]+$/gu,
        '',
      ),
    }))
    .filter((row) => distance(row) < reach && looksLikeName(row.name))
    .sort((a, b) => distance(a) - distance(b));
  return nearest?.name ?? '';
}

function nameItems(prices: Word[], words: Word[]): CartItem[] | undefined {
  const rows = toRows(words);
  const wordRows = toRows(
    words.filter((w) => !isPrice(w) && !/^[-−–]?\$/.test(w.text) && isClear(w)),
  );
  const items = prices.map((price) => ({
    name: nameAboveItemTotal(price, rows) ?? nameNear(price, wordRows),
    price: toCents(price.text),
  }));
  return items.length > 0 && items.every((item) => item.name) ? items : undefined;
}

/** Whether the subtotal, less the savings and with some of the fees, makes the total. A cart can list a fee it hasn't added yet. */
const addsUp = (beforeFees: Cents, fees: Cents[], total: Cents) =>
  fees
    .reduce((sums, fee) => [...sums, ...sums.map((sum) => sum + fee)], [beforeFees])
    .some((sum) => isSameAmount(sum, total));

/** The percentage on the same line as the savings, when there's only one. */
function findPercentOff(text: string, savings: Cents) {
  const amount = (savings / 100).toFixed(2).replace('.', '\\.');
  const percents = new Set([...text.matchAll(/\b(\d{1,2})%/g)].map((m) => Number(m[1])));
  const found = [...percents].filter(
    (p) => p >= 5 && p <= 80 && new RegExp(`${p}%[^\\n]*\\$?${amount}`).test(text),
  );
  return found.length === 1 ? found[0] : undefined;
}

/** Counts products by their own totals, then by their quantities, then as one when one price is the whole cart. */
function countProducts(rows: Word[][], prices: Word[], paid: Cents): number | undefined {
  const itemTotals = rows.flatMap((words) => {
    const label = words.findIndex(
      (w, i) => /^total$/i.test(w.text) && /^item$/i.test(words[i - 1]?.text ?? ''),
    );
    const price = label < 0 ? undefined : words.slice(label).find(isPrice);
    return price ? [toCents(price.text)] : [];
  });
  const sum = itemTotals.reduce((a, b) => a + b, 0);
  if (itemTotals.length > 0 && isSameAmount(sum, paid)) return itemTotals.length;
  // "Qty" is sometimes read as "Qly" or "Q1y".
  const quantities = rows.filter((words) =>
    words.some(
      (w, i) => /^q[tl1i]y/i.test(w.text) && /\d/.test(w.text + (words[i + 1]?.text ?? '')),
    ),
  ).length;
  if (quantities > 0 && pricesThatAddUp(prices, quantities, paid)) return quantities;
  if (prices.length === 1 && isSameAmount(toCents(prices[0].text), paid)) return 1;
  return undefined;
}

const SAVINGS = /^(savings?|discounts?|promotions?|markdowns?)$/i;
const FEES = [/^(shipping|delivery)$/i, /^tax(es)?$/i, /^service$/i, /^small$/i, /^tip$/i];

export function parseCart(words: Word[], store: string): ParsedCart {
  const rows = toRows(words);
  const text = rows.map((r) => textOf(r.words)).join('\n');

  const summary = findAmounts(rows, /^sub-?total/i).sort((a, b) => b.confidence - a.confidence)[0];
  const totals = findAmounts(rows, /^total\b/i, /^(item|sub-?)$/i);
  const totalLine = summary ? totals.findLast((t) => t.middle > summary.middle) : totals.at(-1);
  /** Only what's in the same column as the subtotal, so a price in a "you may also like" row can't get in. */
  const inSummary = (label: RegExp): LabeledAmount | undefined =>
    findAmounts(rows, label).find(
      (a) =>
        !summary ||
        ((Math.abs(a.left - summary.left) < 160 || a.left > summary.left - 40) &&
          a.middle > summary.middle - 4 &&
          (!totalLine || a.middle <= totalLine.middle)),
    );

  const subtotal = summary?.amount;
  const total = totalLine?.amount;
  const savings = inSummary(SAVINGS)?.amount || undefined;
  const paid = subtotal === undefined ? undefined : subtotal - (savings ?? 0);
  const fees = FEES.map((fee) => inSummary(fee)?.amount ?? 0).filter(Boolean);
  const consistent =
    !!summary && (total === undefined ? summary.confidence >= 85 : addsUp(paid!, fees, total));

  // The products are left of the summary, or above it on a phone.
  const left = Math.min(...words.map((w) => w.left));
  const width = Math.max(...words.map((w) => w.right)) - left;
  const isPhone = !!summary && summary.left - left < width * 0.35;
  const isProduct = (w: Word) =>
    !summary || (isPhone ? w.bottom < summary.middle - 12 : w.right < summary.left - 20);
  const productArea = words.filter(isProduct);
  const prices = productArea.filter(isPrice);
  const lineHeight = Math.max(12, ...prices.map(heightOf));
  const productWords = prices
    .map((price) =>
      textOf(
        productArea.filter(
          (w) =>
            w.bottom > price.top - lineHeight * 4 &&
            w.top < price.bottom + lineHeight * 5 &&
            w.confidence > 40,
        ),
      ),
    )
    .join(' ');

  const products =
    paid === undefined
      ? undefined
      : countProducts(
          rows.map((r) => r.words.filter(isProduct)),
          prices,
          paid,
        );
  const productPrices =
    products && paid !== undefined ? pricesThatAddUp(prices, products, paid) : null;
  const isThisStore = STORE_NAMES.find(([domain]) => domain === store)?.[1].test(text);
  return {
    subtotal,
    savings,
    total,
    products,
    percentOff: savings && subtotal ? findPercentOff(text, savings) : undefined,
    consistent,
    items: productPrices ? nameItems(productPrices, productArea) : undefined,
    productWords,
    hasCode: /promo code applied|remove\s+promo|code has\b/i.test(text),
    otherStore: isThisStore
      ? undefined
      : STORE_NAMES.find(([domain, name]) => domain !== store && name.test(text))?.[0],
  };
}

export interface CartFacts {
  /** Enough to compare the codes. */
  cart?: StoreCart;
  /** What was read, to fill in the questions. */
  partial: PartialCart;
}

const PRODUCT_KINDS = [
  ['foundation', /\bfoundation\b/i],
  ['fragrance', /\b(eau de|parfum|perfume|cologne|fragrance)\b/i],
  ['skincare', /\b(serum|moisturi[sz]er|cleanser|sunscreen|toner|skin\s?care)\b/i],
] as const;

/** What the picture settles for this store, and what it only suggests. */
export function toCartFacts(parsed: ParsedCart, store: string): CartFacts {
  const { subtotal, savings = 0, consistent, products } = parsed;
  if (subtotal === undefined || subtotal - savings <= 0) return { partial: {} };
  const paid = subtotal - savings;
  switch (store) {
    case 'vistaprint.com': {
      const partial = {
        products: products ? (Math.min(3, products) as 1 | 2 | 3) : undefined,
        subtotal,
        savings: savings || undefined,
      };
      return partial.products && consistent
        ? { cart: { store, ...partial, products: partial.products }, partial }
        : { partial };
    }
    case 'crocs.com':
      return crocsFacts(parsed, subtotal, savings);
    case 'sephora.com': {
      const kinds = PRODUCT_KINDS.filter(([, words]) => words.test(parsed.productWords));
      const partial = { price: consistent ? paid : undefined, onlyProduct: products === 1 };
      return kinds.length === 1 && consistent
        ? { cart: { store, buying: kinds[0][0], ...partial }, partial }
        : { partial };
    }
    case 'doordash.com':
    case 'adidas.com':
      return consistent
        ? { cart: { store, subtotal: paid }, partial: { subtotal: paid } }
        : { partial: { subtotal: paid } };
    default:
      // Nike's label isn't in a cart, so there's always one question.
      return { partial: { subtotal: consistent ? paid : undefined } };
  }
}

/** The savings are one percentage of everything, or of part of it. The rest is full price. */
function crocsFacts(parsed: ParsedCart, subtotal: Cents, savings: Cents): CartFacts {
  const store = 'crocs.com';
  const paid = subtotal - savings;
  if (!savings)
    return parsed.consistent
      ? { cart: { store, subtotal, onSale: 'none' }, partial: { subtotal, onSale: 'none' } }
      : { partial: { subtotal } };
  if (!parsed.percentOff) return { partial: { subtotal: paid } };
  const fullPrice = subtotal - Math.round(savings / (parsed.percentOff / 100));
  if (fullPrice < -100) return { partial: { subtotal: paid } };
  const partial =
    fullPrice < 100
      ? { subtotal: paid, onSale: 'all' as const }
      : { subtotal: paid, onSale: 'some' as const, fullPrice };
  return parsed.consistent ? { cart: { store, ...partial }, partial } : { partial };
}
