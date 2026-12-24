import { expect, it } from 'vitest';
import { STORES } from '@/data/offers';
import { sortByFit } from './CartMatch';

const crocs = (dollars: number) =>
  sortByFit(STORES['crocs.com']!.codes, dollars * 100).map((c) => c.code);

it('lists the code that could save the most first, and the ones out of reach last', () => {
  expect(crocs(40)).toEqual(['COZY20', 'VISA15', 'SUNNYDEAL20']);
  expect(crocs(80)).toEqual(['COZY20', 'VISA15', 'SUNNYDEAL20']);
  expect(crocs(120)).toEqual(['COZY20', 'SUNNYDEAL20', 'VISA15']);
});

it('never ranks another code above COZY20, which the page says takes off the most', () => {
  for (let dollars = 1; dollars <= 500; dollars++) expect(crocs(dollars)[0]).toBe('COZY20');
});
