import { describe, expect, it } from 'vitest';
import { STORES, isVerified } from '@/data/offers';
import { matchCodes, rankCodes, type StoreCart } from './matchCodes';

describe('Crocs', () => {
  const crocs = (subtotal: number, onSale: 'none' | 'some' | 'all', fullPrice?: number) =>
    matchCodes({ store: 'crocs.com', subtotal, onSale, fullPrice });

  it('recommends the percentage on a full-price cart, and says how much', () => {
    const { best, codes } = crocs(112_00, 'none');
    expect(best).toBe('COZY20');
    expect(codes.COZY20.off).toBe(22_40);
  });
  it('breaks a tie at $100 with the code that worked most recently', () => {
    expect(crocs(100_00, 'none').best).toBe('SUNNYDEAL20');
  });
  it('recommends nothing when it depends on whether sale items count', () => {
    for (const subtotal of [80_00, 112_00, 300_00]) {
      const { best, codes, advice } = crocs(subtotal, 'all');
      expect(best).toBeNull();
      expect(codes.COZY20.fit).toBe('no');
      expect(advice).toContain('doesn’t say if sale items count');
    }
  });
  it('recommends the sure code only if no uncertain one could beat it', () => {
    expect(crocs(120_00, 'some', 60_00).best).toBeNull();
    expect(crocs(160_00, 'some', 110_00).best).toBe('COZY20');
  });
  it('says how far a small cart is from a minimum', () => {
    expect(crocs(46_48, 'none').codes.VISA15).toEqual({
      fit: 'no',
      note: 'Your cart needs $28.52 more',
    });
  });
});

describe('VistaPrint', () => {
  const vistaPrint = (products: 1 | 2 | 3, subtotal: number, savings?: number) =>
    matchCodes({ store: 'vistaprint.com', products, subtotal, savings });

  it('keeps a sale price that a code would raise', () => {
    // A mug at $16.29, on sale for $9.77. 15% off the full price is $13.84.
    const { best, codes, title } = vistaPrint(1, 16_29, 6_52);
    expect(best).toBeNull();
    expect(title).toBe('Keep your sale price');
    expect(codes.AFFBMSM.note).toBe('Would cost $4.07 more than your sale price');
  });
  it('recommends the code when it beats the sale', () => {
    const { best, codes } = vistaPrint(2, 170_78, 6_52);
    expect(best).toBe('AFFBMSM');
    expect(codes.AFFBMSM.off).toBe(27_64);
  });
  it('stops at $100 off', () => {
    expect(vistaPrint(3, 1000_00).codes.AFFBMSM.off).toBe(100_00);
  });
  it('says when a code would end free delivery', () => {
    expect(vistaPrint(3, 110_00).codes.AFFBMSM.note).toBe('Delivery is no longer free');
  });
});

it('Nike goes by the label', () => {
  const labeled = (answer: 'all' | 'some' | 'none') =>
    matchCodes({ store: 'nike.com', labeled: answer, subtotal: 200_00 });
  expect(labeled('all')).toMatchObject({ best: 'FINISH', codes: { FINISH: { off: 50_00 } } });
  expect(labeled('some').best).toBeNull();
  expect(labeled('none').codes.FINISH.fit).toBe('no');
});

it('Sephora recommends nothing that depends on the account', () => {
  const buying = (kind: 'foundation' | 'fragrance' | 'other') =>
    matchCodes({ store: 'sephora.com', buying: kind, price: 60_00, onlyProduct: true }).best;
  expect([buying('foundation'), buying('fragrance'), buying('other')]).toEqual([null, null, null]);
});

it('DoorDash and adidas go by the minimum', () => {
  const doorDash = (subtotal: number) => matchCodes({ store: 'doordash.com', subtotal });
  expect(doorDash(40_00).best).toBe('HAIR10');
  expect(doorDash(39_99).best).toBeNull();
  const adidas = (subtotal: number) => matchCodes({ store: 'adidas.com', subtotal }).codes.STEP50;
  expect([adidas(100_00).off, adidas(174_99).off, adidas(175_00).off]).toEqual([
    25_00, 25_00, 50_00,
  ]);
});

describe('at every store', () => {
  const CARTS: StoreCart[] = [10_00, 60_00, 120_00, 400_00].flatMap((subtotal): StoreCart[] => [
    { store: 'vistaprint.com', products: 1, subtotal },
    { store: 'vistaprint.com', products: 3, subtotal, savings: Math.round(subtotal * 0.3) },
    { store: 'crocs.com', subtotal, onSale: 'none' },
    { store: 'crocs.com', subtotal, onSale: 'all' },
    { store: 'nike.com', labeled: 'all', subtotal },
    { store: 'nike.com', labeled: 'none' },
    { store: 'sephora.com', buying: 'skincare', price: subtotal, onlyProduct: true },
    { store: 'sephora.com', buying: 'other' },
    { store: 'doordash.com', subtotal },
    { store: 'adidas.com', subtotal },
  ]);
  const codesAt = (cart: StoreCart) => STORES[cart.store]!.codes;

  it('answers for every code on the page, best first', () => {
    for (const cart of CARTS) {
      const match = matchCodes(cart);
      const ranked = rankCodes(match);
      expect(ranked.toSorted()).toEqual(
        codesAt(cart)
          .map((c) => c.code)
          .toSorted(),
      );
      if (match.best) expect(ranked[0]).toBe(match.best);
    }
  });
  it('recommends only a verified code that takes something off, and otherwise says why not', () => {
    for (const cart of CARTS) {
      const { best, codes, title, advice } = matchCodes(cart);
      if (best) {
        expect(isVerified(codesAt(cart).find((c) => c.code === best)!)).toBe(true);
        expect(codes[best].off).toBeGreaterThan(0);
      } else expect([title, advice].every(Boolean)).toBe(true);
    }
  });
  it('never names a code, because they’re covered until someone asks', () => {
    for (const cart of CARTS) {
      const { codes, title, advice } = matchCodes(cart);
      const text = [title, advice, ...Object.values(codes).map((c) => c.note)].join(' ');
      for (const { code } of codesAt(cart)) expect(text).not.toContain(code);
    }
  });
});
