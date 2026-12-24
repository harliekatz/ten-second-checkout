import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import logoSizes from './logoSizes.json';
import { nextStep } from './nextSteps';
import raw from './offers.json';
import { FEATURED_CODES, STORES, codesElsewhere, isRestriction } from './offers';
import { loadStores } from './stores';

const stores = Object.entries(STORES).map(([domain, store]) => ({ domain, ...store! }));
const urls = stores.flatMap((s) => [
  s.cart?.url,
  ...s.sales.map((sale) => sale.url),
  ...s.codes.flatMap((c) => [c.source?.url, c.look?.link]),
]);

/** offers.json is edited by hand or regenerated, so this checks what the types can't. */
describe('offers.json', () => {
  it('links only to secure addresses', () => {
    for (const url of urls) if (url) expect(url).toMatch(/^https:\/\//);
  });
  it('gives every offer its own id', () => {
    const ids = stores.flatMap((s) => [...s.codes, ...s.moreCodes].map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('says what every full coupon leaves out and what is not confirmed', () => {
    for (const { codes } of stores)
      for (const { eligibility, steps } of codes) {
        expect(steps.length).toBeGreaterThan(0);
        expect(eligibility.excludes.length).toBeGreaterThan(0);
        expect(eligibility.unconfirmed.length).toBeGreaterThan(0);
      }
  });
  it('never calls a result a checkout test, because none on record is one', () => {
    for (const { codes } of stores) for (const c of codes) expect(c.proof?.by).not.toBe('test');
  });
  it('suggests codes from other stores only', () => {
    for (const { domain, elsewhere } of stores) {
      const offers = codesElsewhere(domain);
      expect(offers).toHaveLength(elsewhere.length);
      expect(offers.map((o) => o.domain)).not.toContain(domain);
    }
  });
  it('compares only codes the VistaPrint page shows', () => {
    const shown = STORES['vistaprint.com']!.codes.map((c) => c.code);
    for (const { code } of raw.comparison.offers) expect(shown).toContain(code);
  });
  it('fills in every featured code', () => {
    for (const f of FEATURED_CODES) {
      expect([f.uses, f.confirmed, f.cart.url]).not.toContain('');
      expect(f.confirmedBy).toBe(STORES[f.domain]!.codes.find((c) => c.code === f.code)!.proof!.by);
    }
  });
});

it('sets apart the conditions that can rule someone out', () => {
  expect(['Members only', '$100+ orders', 'Select styles'].every(isRestriction)).toBe(true);
  expect(['Storewide', 'No minimum'].some(isRestriction)).toBe(false);
});

it('suggests another code on the same page when one is refused', () => {
  const ids = STORES['vistaprint.com']!.codes.map((c) => c.id);
  for (const offer of [
    ...STORES['vistaprint.com']!.codes,
    ...STORES['vistaprint.com']!.moreCodes,
  ]) {
    const { action } = nextStep(offer, 'refused');
    if (action?.kind !== 'try') throw new Error(`${offer.code} has no code to try next`);
    expect(ids).toContain(action.id);
    expect(action.id).not.toBe(offer.id);
  }
});

it('has a logo file for every store that says it has one', async () => {
  const domains = new Set((await loadStores()).map((s) => s.domain));
  for (const domain of Object.keys(logoSizes)) {
    expect(domains).toContain(domain);
    expect(existsSync(`public/logos/${domain}.webp`), domain).toBe(true);
  }
});
