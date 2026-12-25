import { describe, expect, it } from 'vitest';
import { couldWork, meetsLimit } from '@/components/CodeFilters';
import { STORES, hasEnded, isVerified, verifiedFirst, type Code } from './offers';
import { MAIN_STORES, TOP_STORES, countAt } from './stores';

const stores = Object.entries(STORES).map(([domain, store]) => ({ domain, ...store! }));
const all = stores.flatMap((store) => store.codes);
const code = (over: Partial<Code>): Code => ({ ...all[0], ...over });

describe('the data', () => {
  it('has a page for each main store, and one for Apple with no codes', () => {
    expect(stores.map((s) => s.domain).toSorted()).toEqual(
      [...MAIN_STORES.map((s) => s.domain), 'apple.com'].toSorted(),
    );
    expect(STORES['apple.com']!.codes).toEqual([]);
  });
  it('counts the codes the page shows', () => {
    for (const store of MAIN_STORES)
      expect(countAt(store)).toBe(STORES[store.domain]!.codes.length);
    expect(countAt(TOP_STORES.find((s) => s.domain === 'temu.com')!)).toBe(15);
  });
  it('has no code twice', () => {
    expect(new Set(all.map((c) => c.code)).size).toBe(all.length);
  });
  it('says when a code was last used, since its card does', () => {
    for (const c of all) if (c.status === 'used') expect([c.code, c.on]).not.toContain(undefined);
  });
  it('links only to secure addresses', () => {
    const urls = stores.flatMap((s) => [s.cart?.url ?? 'https://', ...s.deals.map((d) => d.url)]);
    expect(urls.filter((url) => !url.startsWith('https://'))).toEqual([]);
  });
  it('never names a code in a review, a term or a detail', () => {
    for (const { codes, reviews, terms } of stores) {
      const text = JSON.stringify([reviews, terms, codes.map((c) => [c.title, c.details])]);
      for (const c of codes) expect(text).not.toMatch(new RegExp(`\\b${c.code}\\b`));
    }
  });
  it('shows a limit for everything the filters ask about', () => {
    for (const c of all) {
      const met = (answers: Parameters<typeof meetsLimit>[1]) =>
        c.limits?.some((limit) => meetsLimit(limit, answers)) ?? false;
      if (c.needs?.minimum)
        expect([c.code, met({ total: c.needs.minimum })]).toEqual([c.code, true]);
      if (met({ member: true })) expect(c.needs?.member).toBe(true);
      if (met({ newCustomer: true })) expect(c.needs?.newCustomer).toBe(true);
    }
  });
});

it('puts verified codes first, the most used at the top', () => {
  for (const { codes } of stores) {
    const sorted = verifiedFirst(codes);
    const verified = sorted.filter(isVerified);
    expect(sorted.slice(0, verified.length)).toEqual(verified);
    const uses = verified.map((c) => c.timesUsed);
    expect(uses).toEqual(uses.toSorted((a, b) => b - a));
  }
});

it('filters out only what an answer rules out', () => {
  const plain = code({ needs: undefined });
  const minimum = code({ needs: { minimum: 75_00 } });
  const members = code({ needs: { member: true } });
  expect(couldWork(plain, { total: 1_00, member: false, newCustomer: false })).toBe(true);
  expect(couldWork(minimum, {})).toBe(true);
  expect(couldWork(minimum, { total: 74_99 })).toBe(false);
  expect(couldWork(minimum, { total: 75_00 })).toBe(true);
  expect(couldWork(members, { member: true })).toBe(true);
  expect(couldWork(members, { member: false })).toBe(false);
});

it('ends a code after its last day, not on it', () => {
  const ending = code({ ends: 'Dec 31' });
  expect(hasEnded(ending, new Date(2026, 11, 31, 23))).toBe(false);
  expect(hasEnded(ending, new Date(2027, 0, 1))).toBe(true);
  expect(hasEnded(code({ ends: undefined }), new Date(2030, 0, 1))).toBe(false);
});
