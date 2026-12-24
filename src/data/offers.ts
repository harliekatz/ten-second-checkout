/**
 * Every code, sale and condition the pages show, read from offers.json.
 * The file is a dated snapshot. Nothing here is fetched, and nothing updates on its own.
 */
import raw from './offers.json';

export interface Cart {
  /** The store's own word for it: bag, basket or cart. */
  label: string;
  url: string;
}

/** Whose word it is that a code worked. */
export type ProofSource = 'test' | 'user' | 'shopper';

export interface Proof {
  by: ProofSource;
  /** The date on record. */
  on: string;
  /** An example time, for the codes the homepage features. It isn't worked out from the date. */
  ago?: string;
}

export interface Eligibility {
  who: string;
  /** Not everyone can use it. */
  limited?: boolean;
  /** The order minimum, like "$75". */
  minimum?: string;
  worksOn: string[];
  excludes: string[];
  /** What nobody has confirmed. It gets its own list, so a gap never reads as a yes. */
  unconfirmed: string[];
  ends?: string;
}

export interface Code {
  /** What the event log calls it. */
  id: string;
  code: string;
  /** The offer in a phrase, for short lists and screen readers. */
  amount: string;
  scope: string;
  /** Each amount with the condition that earns it. One for most codes, three where the discount comes in steps. */
  steps: [amount: string, condition: string][];
  /** Conditions that eligibility doesn't already cover. */
  tags: string[];
  /** A label to look for on the store's own product pages. */
  look?: { label: string; link: string };
  proof?: Proof;
  uses?: string;
  eligibility: Eligibility;
  source?: { label: string; url?: string };
}

/** A code with an amount but few published terms. */
export interface MinorCode {
  id: string;
  code: string;
  amount: string;
  tags?: string[];
  note?: string;
  /** "Last used" isn't a success, because a use can save nothing. */
  lastUsed: string;
  notWorking?: boolean;
}

/** Something the store takes off without a code. */
export interface Sale {
  amount: string;
  scope?: string;
  tags: string[];
  url: string;
  action: string;
}

export interface StoreOffers {
  name: string;
  cart?: Cart;
  codes: Code[];
  moreCodes: MinorCode[];
  sales: Sale[];
  /** Codes from other stores, for the row that ends the page. */
  elsewhere: string[];
}

/** One code in a list that mixes stores. */
export interface FeaturedCode {
  id: string;
  domain: string;
  store: string;
  cart: Cart;
  code: string;
  amount: string;
  scope: string;
  tags: string[];
  uses: string;
  confirmed: string;
  confirmedBy: ProofSource;
}

export const STORES = raw.stores as unknown as Record<string, StoreOffers | undefined>;
export const READ_ON = raw.readOn;

export const FEATURED_CODES: FeaturedCode[] = raw.featured.map(({ store: domain, code, tags }) => {
  const store = STORES[domain];
  const found = store?.codes.find((c) => c.code === code);
  if (!store?.cart || !found?.proof)
    throw new Error(`Featured code ${code} is missing from ${domain}`);
  return {
    id: found.id,
    domain,
    store: store.name,
    cart: store.cart,
    code,
    amount: found.amount,
    scope: found.scope,
    tags,
    uses: found.uses ?? '',
    confirmed: found.proof.ago ?? found.proof.on,
    confirmedBy: found.proof.by,
  };
});

export const codesElsewhere = (domain: string): FeaturedCode[] =>
  (STORES[domain]?.elsewhere ?? []).flatMap(
    (code) => FEATURED_CODES.find((f) => f.code === code) ?? [],
  );

export const PROOF_LABEL: Record<ProofSource, string> = {
  test: 'Checkout tested',
  user: 'Community verified',
  shopper: 'Shopper reported success',
};

/** Conditions that can rule someone out are set apart from the ones that only inform. */
export const isRestriction = (tag: string) =>
  /only|\+ |first$|^Select |^Excludes|student|military|members/i.test(tag);
