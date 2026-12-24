import { beforeAll, describe, expect, it } from 'vitest';
import { countCodes, domainIn, findStores, loadStores } from './stores';

const first = (query: string) => findStores(query, 1)[0]?.domain;

describe('finding a store', () => {
  beforeAll(loadStores);

  it('works by name, whatever the case', () => {
    expect(first('nike')).toBe('nike.com');
    expect(first('VISTAPRINT')).toBe('vistaprint.com');
    expect(first('home dep')).toBe('homedepot.com');
  });
  it('ignores the words people add to a search', () => {
    expect(first('nike promo code')).toBe('nike.com');
    expect(first('coupons for sephora')).toBe('sephora.com');
  });
  it('reads the store out of a pasted link', () => {
    expect(first('https://www.crocs.com/p/classic-clog/10001.html?color=001')).toBe('crocs.com');
    expect(first('shop.nike.com')).toBe('nike.com');
    expect(domainIn('https://www.crocs.com/cart')).toBe('crocs.com');
  });
  it('forgives one slip', () => {
    for (const typo of ['nkie', 'vistaprnit', 'sephorra']) expect(first(typo)).toBeDefined();
    expect(first('vistaprnit')).toBe('vistaprint.com');
    expect(first('sephorra')).toBe('sephora.com');
  });
  it('finds Apple, which has no codes', () => {
    expect(findStores('apple', 1)[0]).toMatchObject({ domain: 'apple.com', count: 0 });
  });
  it('finds nothing rather than guessing', () => {
    expect(findStores('zzqqxx')).toEqual([]);
    expect(findStores('https://nosuchstore.example')).toEqual([]);
    expect(findStores('   ')).toEqual([]);
  });
});

it('counts codes in words', () => {
  expect([countCodes(1), countCodes(19)]).toEqual(['1 code', '19 codes']);
});
