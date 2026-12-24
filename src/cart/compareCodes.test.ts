import { describe, expect, it } from 'vitest';
import { compareCodes, formatMoney } from './compareCodes';

describe('comparing codes with the price someone already has', () => {
  it('says to keep a sale price that beats every code', () => {
    // One mug, $16.29 on sale for $9.77. 15% off the full price is $13.84.
    expect(compareCodes({ products: 1, subtotal: 16_29, savings: 6_52 })).toMatchObject({
      now: 9_77,
      code: { code: 'AFFBMSM', total: 13_84 },
      worthIt: false,
      difference: 4_07,
    });
  });
  it('recommends a code that beats the sale', () => {
    // The same mug with 50 tote bags at full price: 20% off two products.
    expect(compareCodes({ products: 2, subtotal: 170_78, savings: 6_52 })).toMatchObject({
      now: 164_26,
      code: { code: 'AFFBMSM', total: 136_62 },
      worthIt: true,
    });
  });
  it('uses a spending discount only once the order reaches its minimum', () => {
    expect(compareCodes({ products: 1, subtotal: 99_99 }).code?.code).toBe('AFFBMSM');
    // At $250, $55 off beats 15%.
    expect(compareCodes({ products: 1, subtotal: 250_00 }).code).toEqual({
      code: 'SAVEBIG',
      total: 195_00,
    });
  });
  it('prefers the code with fewer conditions when two cost the same', () => {
    // 15% of $100 is $15, the same as SAVEBIG's first step.
    expect(compareCodes({ products: 1, subtotal: 100_00 }).code?.code).toBe('AFFBMSM');
  });
  it('caps a percentage at $100 off', () => {
    expect(compareCodes({ products: 3, subtotal: 1000_00 }).code?.total).toBe(900_00);
  });
  it('mentions a first-order code without assuming it applies', () => {
    const { code, ifFirstOrder } = compareCodes({ products: 1, subtotal: 80_00 });
    expect(code?.code).toBe('AFFBMSM');
    expect(ifFirstOrder).toEqual({ code: 'NEW20', total: 64_00 });
    expect(compareCodes({ products: 2, subtotal: 80_00 }).ifFirstOrder).toBeNull();
  });
  it('warns when a code would take the order below free delivery', () => {
    expect(compareCodes({ products: 1, subtotal: 110_00 }).losesFreeDelivery).toBe(true);
    expect(compareCodes({ products: 1, subtotal: 90_00 }).losesFreeDelivery).toBe(false);
  });
  it('says when it is close', () => {
    expect(compareCodes({ products: 1, subtotal: 10_00 }).close).toBe(true);
  });
});

describe('formatMoney', () => {
  it('drops empty cents and groups thousands', () => {
    expect([0, 5, 16_29, 1234_00].map(formatMoney)).toEqual(['$0', '$0.05', '$16.29', '$1,234']);
  });
});
