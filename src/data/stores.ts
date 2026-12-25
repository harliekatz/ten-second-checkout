/** The store list and its search. The best-known stores load with the page, the other 670 or so when someone goes looking. */
import { STORES } from './offers';

export interface StoreEntry {
  name: string;
  domain: string;
  count: number;
  category: string;
}

const entry = (name: string, domain: string, count: number, category: string): StoreEntry => ({
  name,
  domain,
  count,
  category,
});

/** Loaded with the page. Counts are SimplyCodes' own, Dec 22, 2026. */
export const TOP_STORES: StoreEntry[] = [
  entry('Nike', 'nike.com', 1, 'Apparel'),
  entry('VistaPrint', 'vistaprint.com', 19, 'Business'),
  entry('Sephora', 'sephora.com', 16, 'Beauty'),
  entry('Temu', 'temu.com', 15, 'Shopping'),
  entry('Instacart', 'instacart.com', 11, 'Food'),
  entry('Crocs', 'crocs.com', 10, 'Apparel'),
  entry('Staples', 'staples.com', 10, 'Business'),
  entry('Walgreens', 'walgreens.com', 9, 'Health'),
  entry('SHEIN', 'us.shein.com', 9, 'Apparel'),
  entry('adidas', 'adidas.com', 7, 'Apparel'),
  entry('Home Depot', 'homedepot.com', 7, 'Home'),
  entry('DoorDash', 'doordash.com', 6, 'Food'),
  entry('Etsy', 'etsy.com', 6, 'Shopping'),
  entry('Mercari', 'mercari.com', 11, 'Shopping'),
  entry('Ulta Beauty', 'ulta.com', 7, 'Beauty'),
  entry('Fashion Nova', 'fashionnova.com', 7, 'Apparel'),
  entry('Nespresso', 'nespresso.com', 7, 'Home'),
  entry('Papa John’s', 'papajohns.com', 6, 'Food'),
  entry('Michaels', 'michaels.com', 5, 'Hobbies'),
  entry('DSW', 'dsw.com', 5, 'Apparel'),
  entry('Old Navy', 'oldnavy.gap.com', 4, 'Apparel'),
  entry('Chewy', 'chewy.com', 3, 'Pets'),
  entry('eBay', 'ebay.com', 3, 'Shopping'),
  entry('Jiffy Lube', 'jiffylube.com', 7, 'Automotive'),
  entry('Spirit Halloween', 'spirithalloween.com', 6, 'Apparel'),
];

const pick = (...domains: string[]) =>
  domains.map((domain) => TOP_STORES.find((store) => store.domain === domain)!);

/** The stores with a page of codes here, in the order every list shows them. */
export const MAIN_STORES = pick(
  'vistaprint.com',
  'adidas.com',
  'doordash.com',
  'sephora.com',
  'crocs.com',
  'nike.com',
);
/** The homepage's twelve, in an order where no two neighbours are the same colour. */
export const POPULAR_STORES = [
  ...MAIN_STORES,
  ...pick(
    'temu.com',
    'walgreens.com',
    'us.shein.com',
    'staples.com',
    'instacart.com',
    'homedepot.com',
  ),
];
/** The well-known stores, before the rest of a list. */
const LEADING_STORES = [
  ...POPULAR_STORES,
  ...TOP_STORES.filter((store) => !POPULAR_STORES.includes(store)),
];

/** SimplyCodes keeps a page for Apple and says it has no codes, so it can be found but isn't in the list of stores with verified ones. */
const WITHOUT_CODES: StoreEntry[] = [entry('Apple', 'apple.com', 0, 'Electronics')];

/** Between equal matches, the stores with a full record come first. */
const PRIORITY = new Set(['nike.com', 'vistaprint.com']);

let all: StoreEntry[] | null = null;
let loading: Promise<StoreEntry[]> | null = null;

/** The whole list. If it can't be fetched, the well-known stores still work and the next try asks again. */
export const loadStores = () =>
  (loading ??= import('./stores.json').then(
    (file) => {
      const rows = file.default as [string, string, number, string][];
      all = rows
        .filter(([, domain]) => !WITHOUT_CODES.some((s) => s.domain === domain))
        .map(([name, domain, count, category]) =>
          entry(
            name,
            domain,
            count,
            TOP_STORES.find((s) => s.domain === domain)?.category ?? category,
          ),
        )
        .concat(WITHOUT_CODES);
      return all;
    },
    () => {
      loading = null;
      return knownStores();
    },
  ));
export const knownStores = () => all ?? [...TOP_STORES, ...WITHOUT_CODES];

/** The number beside a store's name is the number of codes on its page. For the other stores it's SimplyCodes' own count. */
export const countAt = ({ domain, count }: StoreEntry) => STORES[domain]?.codes.length || count;
export const countCodes = (n: number) => `${n} ${n === 1 ? 'code' : 'codes'}`;

/** Well-known names first, then whoever has the most codes. */
export const knownStoresFirst = (list: StoreEntry[]) => {
  const rank = new Map(LEADING_STORES.map((s, i) => [s.domain, i]));
  return [...list].sort(
    (a, b) => (rank.get(a.domain) ?? 99) - (rank.get(b.domain) ?? 99) || b.count - a.count,
  );
};

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');

/** One typing slip: a letter wrong, missing, extra or swapped. */
function isOneSlipAway(typed: string, name: string): boolean {
  // The name is cut to the typed length plus one, so a missing or swapped letter near the end needs a shorter version too.
  for (const target of [name, name.slice(0, -1), name.slice(0, -2)]) {
    let i = 0;
    while (i < typed.length && typed[i] === target[i]) i++;
    const wrong = typed.slice(i + 1) === target.slice(i + 1);
    const extra = typed.slice(i + 1) === target.slice(i);
    const missing = typed.slice(i) === target.slice(i + 1);
    const swapped =
      typed[i] === target[i + 1] &&
      typed[i + 1] === target[i] &&
      typed.slice(i + 2) === target.slice(i + 2);
    if (wrong || extra || missing || swapped) return true;
  }
  return false;
}

const LINK = /^\s*(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:[/?#:]\S*)?\s*$/i;
const FILLER = /\b(promo(tion)?s?|coupons?|discounts?|vouchers?|codes?|deals?|offers?|for|at)\b/gi;

/** The store in a pasted product link, if that's what this is. */
export const domainIn = (query: string) =>
  LINK.exec(query)?.[1]
    .toLowerCase()
    .replace(/^www\./, '');

function findByDomain(domain: string, list: StoreEntry[]) {
  // shop.nike.com, then nike.com.
  for (let rest = domain; rest.includes('.'); rest = rest.slice(rest.indexOf('.') + 1)) {
    const hits = list.filter((s) => s.domain === rest || s.domain.endsWith(`.${rest}`));
    if (hits.length) return hits;
  }
  return [];
}

/** How well a store matches, best first. Null when it doesn't. */
function matchRank(store: StoreEntry, typed: string): number | null {
  const name = normalize(store.name);
  const words = store.name.toLowerCase().split(/[^a-z0-9]+/);
  if (name === typed) return 0;
  if (name.startsWith(typed) || normalize(store.domain).startsWith(typed)) return 1;
  if (words.some((word) => word.startsWith(typed))) return 2;
  if (typed.length > 2 && name.includes(typed)) return 3;
  if (typed.length > 3 && isOneSlipAway(typed, name.slice(0, typed.length + 1))) return 4;
  return null;
}

function findByName(query: string, list: StoreEntry[]) {
  const typed = normalize(query);
  if (!typed) return [];
  const hasPage = (s: StoreEntry) => Number(PRIORITY.has(s.domain));
  return list
    .flatMap((store) => {
      const rank = matchRank(store, typed);
      return rank === null ? [] : { store, rank };
    })
    .sort(
      (a, b) =>
        a.rank - b.rank || hasPage(b.store) - hasPage(a.store) || b.store.count - a.store.count,
    )
    .map((hit) => hit.store);
}

/** Finds a store by name, by a pasted link, or from something like "nike promo code". */
export function findStores(query: string, limit = 6, list = knownStores()): StoreEntry[] {
  const domain = domainIn(query);
  if (domain) return findByDomain(domain, list).slice(0, limit);
  const hits = findByName(query, list);
  const withoutFiller = query.replace(FILLER, ' ').trim();
  return (hits.length ? hits : findByName(withoutFiller, list)).slice(0, limit);
}
