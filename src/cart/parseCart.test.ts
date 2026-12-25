import { describe, expect, it } from 'vitest';
import { findStore, parseCart, toCartFacts } from './parseCart';
import type { Word } from './readPicture';

/**
 * Lines the way Tesseract gives them, laid out like real carts opened in December 2026. Misreadings are kept as they came.
 * A number after | is how sure the reader was of that word.
 */
type Line = [top: number, left: number, text: string];
const page = (...lines: Line[]): Word[] =>
  lines.flatMap(([top, start, line]) => {
    let left = start;
    return line.split(' ').map((part) => {
      const [text, confidence] = part.split('|');
      const right = left + text.length * 14;
      const word = {
        text,
        left,
        right,
        top,
        bottom: top + 26,
        confidence: Number(confidence ?? 95),
      };
      left = right + 10;
      return word;
    });
  });
const read = (words: Word[], store: string) => toCartFacts(parseCart(words, store), store);

const NIKE = page(
  [10, 700, 'Extra 25% Off Select Styles Use code FINISH at checkout'],
  [90, 150, 'Bag'],
  [90, 1640, 'Summary'],
  [190, 510, 'Nike Killshot 2 Leather'],
  [190, 1500, '$100'],
  [350, 1640, 'Subtotal @'],
  [350, 2230, '$200'],
  [420, 1640, 'Estimated Shipping & Handling'],
  [420, 2240, 'Free'],
  [500, 1640, 'Estimated Tax ©|58'],
  [620, 1640, 'Total'],
  [620, 2230, '$200'],
  [1000, 510, 'Nike Killshot 2 Leather'],
  [1000, 1500, '$100'],
);
const CROCS = page(
  [30, 30, 'Crocs Sale Women Men Kids'],
  [220, 120, 'Cart (1 Item)'],
  [470, 360, 'Classic Clog'],
  [650, 900, '$49.09.$3749|14 (25%)'],
  [550, 1490, 'Item|56 Subtotal'],
  [550, 2110, '$49.99'],
  [610, 1490, 'Shipping'],
  [610, 2120, '$8.99'],
  [680, 1490, 'Discount'],
  [680, 2100, '-$12.50'],
  [740, 1490, 'Estimated Tax'],
  [740, 2120, '$0.00'],
  [800, 1490, '25% Off Select Styles'],
  [800, 2100, '-$12.50'],
  [860, 160, '$3.99 $1.97 $2.00'],
  [960, 1490, 'Estimated Total'],
  [960, 2110, '$46.48'],
);
const VISTAPRINT = page(
  [20, 80, 'VistaPrint'],
  [90, 80, 'My Cart'],
  [180, 480, 'Custom Mugs'],
  [180, 1520, 'Subtotal'],
  [180, 2250, '$16.29'],
  [230, 1520, 'Savings'],
  [230, 2250, '-$6.52'],
  [290, 1520, 'Shipping (calculated at checkout)'],
  [440, 1520, 'Total due'],
  [440, 2260, '$9.77'],
  [620, 480, 'Item total'],
  [620, 1150, '$9.77'],
);
const sephora = (product: string) =>
  page(
    [20, 60, 'SEPHORA'],
    [300, 400, product],
    [340, 400, '$48.00'],
    [800, 1500, 'Subtotal'],
    [800, 2200, '$48.00'],
    [990, 1500, 'Estimated Total'],
    [990, 2200, '$48.00'],
  );
const doorDash = (restaurant: string, total: string) =>
  page(
    [20, 60, 'DoorDash'],
    [120, 60, restaurant],
    [200, 60, 'Paper towels'],
    [200, 700, '$12.50'],
    [260, 60, 'Dish soap'],
    [260, 700, '$9.50'],
    [420, 60, 'Subtotal'],
    [420, 700, '$22.00'],
    [480, 60, 'Delivery Fee'],
    [480, 700, '$1.99'],
    [540, 60, 'Service Fee'],
    [540, 700, '$3.30'],
    [600, 60, 'Total'],
    [600, 700, total],
  );

describe('reading a cart', () => {
  it('Nike: gets the subtotal, and leaves the label to the shopper', () => {
    expect(read(NIKE, 'nike.com')).toEqual({ partial: { subtotal: 200_00 } });
  });
  it('Crocs: works out what’s paid, and that all of it is on sale', () => {
    expect(read(CROCS, 'crocs.com').cart).toEqual({
      store: 'crocs.com',
      subtotal: 37_49,
      onSale: 'all',
    });
  });
  it('Crocs: savings on part of a cart leave the rest at full price', () => {
    const cart = page(
      [20, 20, 'Crocs'],
      [100, 1500, 'Item Subtotal'],
      [100, 2100, '$109.99'],
      [160, 1500, 'Discount'],
      [160, 2100, '-$12.50'],
      [220, 1500, '25% Off Select Styles'],
      [220, 2100, '-$12.50'],
      [300, 1500, 'Estimated Total'],
      [300, 2100, '$97.49'],
    );
    expect(read(cart, 'crocs.com').cart).toMatchObject({ onSale: 'some', fullPrice: 59_99 });
  });
  it('VistaPrint: gets the sale, the number of products and their names', () => {
    expect(read(VISTAPRINT, 'vistaprint.com').cart).toEqual({
      store: 'vistaprint.com',
      products: 1,
      subtotal: 16_29,
      savings: 6_52,
    });
    expect(parseCart(VISTAPRINT, 'vistaprint.com').items).toEqual([
      { name: 'Custom Mugs', price: 9_77 },
    ]);
  });
  it('VistaPrint: asks how many products when only the summary shows', () => {
    const summary = VISTAPRINT.filter((word) => word.left > 1400);
    const { cart, partial } = read(summary, 'vistaprint.com');
    expect(cart).toBeUndefined();
    expect(partial).toMatchObject({ subtotal: 16_29, savings: 6_52, products: undefined });
  });
  it('Sephora: tells a foundation from a perfume, and asks about anything else', () => {
    const buying = (product: string) => read(sephora(product), 'sephora.com').cart;
    expect(buying('Soft Matte Foundation')).toMatchObject({ buying: 'foundation', price: 48_00 });
    expect(buying('Vanilla Eau de Parfum')).toMatchObject({ buying: 'fragrance' });
    expect(buying('Lip Balm')).toBeUndefined();
  });
  it('DoorDash: gets the subtotal past its fees, and isn’t fooled by another store’s name', () => {
    expect(read(doorDash('Corner Market', '$27.29'), 'doordash.com').cart).toMatchObject({
      subtotal: 22_00,
    });
    expect(findStore(doorDash('Sephora', '$27.29'))).toBe('doordash.com');
  });
});

describe('what it won’t trust', () => {
  it('numbers that don’t add up', () => {
    const misread = VISTAPRINT.map((w) => (w.text === '-$6.52' ? { ...w, text: '-$8.52' } : w));
    expect(parseCart(misread, 'vistaprint.com').consistent).toBe(false);
    expect(read(misread, 'vistaprint.com').cart).toBeUndefined();
    expect(read(doorDash('Corner Market', '$31.29'), 'doordash.com').cart).toBeUndefined();
  });
  it('a price that lost its decimal point', () => {
    const subtotal = (text: string) => parseCart(page([10, 10, text]), 'nike.com').subtotal;
    expect(subtotal('Subtotal $3749')).toBeUndefined();
    expect(subtotal('Subtotal $1,250')).toBe(1250_00);
  });
  it('a page with no cart on it', () => {
    const words = page([10, 10, 'Women Men Kids'], [90, 10, 'New arrivals $64.00']);
    expect(read(words, 'crocs.com')).toEqual({ partial: {} });
  });
  it('another store’s cart, or one with a code already on it', () => {
    expect(parseCart(NIKE, 'crocs.com').otherStore).toBe('nike.com');
    const withCode = [...VISTAPRINT, ...page([700, 1500, 'Promo code applied successfully.'])];
    expect(parseCart(withCode, 'vistaprint.com').hasCode).toBe(true);
  });
});
