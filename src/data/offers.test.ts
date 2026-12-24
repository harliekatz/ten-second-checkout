import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import logoSizes from './logoSizes.json';
import { nextStep } from './nextSteps';
import raw from './offers.json';
import { FEATURED_CODES, STORES, isRestriction } from './offers';
import { loadStores } from './stores';

const stores = Object.entries(STORES).map(([domain, store]) => ({ domain, ...store! }));
const urls = stores.flatMap((s) => [
  s.cart?.url,
  ...s.sales.map((sale) => sale.url),
  ...s.codes.flatMap((c) => [c.source?.url, c.label?.stylesUrl, c.label?.example.photo]),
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
  it('says for every code what it covers, what it leaves out, when it ends and what is not published', () => {
    for (const { codes } of stores)
      for (const { terms, results, ifRefused } of codes) {
        const named = terms.map(([term]) => term);
        for (const term of ['Works on', 'Doesn’t work on', 'Ends', 'Not published'])
          expect(named).toContain(term);
        expect(results.length).toBeGreaterThan(0);
        expect(ifRefused).not.toBe('');
      }
  });
  it('calls recent evidence good only where the latest result worked', () => {
    for (const { codes } of stores)
      for (const { trust, results } of codes)
        if (trust.level === 'good') {
          expect(results[0].worked).toBe(true);
          expect(trust.text).toBe(`Last reported working ${results[0].when}`);
        }
  });
  it('gives the same time on the homepage as on the store page', () => {
    for (const { store: domain, code } of raw.featured) {
      const offer = STORES[domain]!.codes.find((c) => c.code === code)!;
      const short = offer.results[0].when.replace(/ (hour|day)s? /, (_, unit) => `${unit[0]} `);
      expect(offer.proof!.ago).toBe(short);
    }
  });
  it('sends a refused code only to another code on the same page', () => {
    for (const { codes } of stores)
      for (const { id, tryNext } of codes) {
        if (!tryNext) continue;
        expect(tryNext.id).not.toBe(id);
        expect(codes.find((c) => c.id === tryNext.id)?.code).toBe(tryNext.code);
      }
  });
  it('has no working code on record for Apple, which says it has none', () => {
    expect(STORES['apple.com']!.tried!.some((r) => r.worked)).toBe(false);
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
