/**
 * Every code, sale and condition the pages show, read from offers.json.
 * The file is a snapshot, and nothing updates on its own. Results, their times and some conditions are examples. The README says which.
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

/** How strong the evidence is that a code works now: recent successes, mixed results, or nothing recent. */
export interface Trust {
  level: 'good' | 'mixed' | 'none';
  text: string;
}

export interface Result {
  worked: boolean;
  /** What was in the cart. */
  cart: string;
  /** What happened to the total. */
  outcome: string;
  by: 'Checkout test' | 'Shopper';
  when: string;
}

/** One style from the store's own sale page, with the label that says a code covers it. */
export interface LabeledExample {
  name: string;
  kind: string;
  price: string;
  label: string;
  /** On the store's site. */
  photo: string;
}

export interface Code {
  /** What the event log calls it. */
  id: string;
  code: string;
  /** The offer in a phrase, for short lists and screen readers. */
  amount: string;
  scope: string;
  /** The order minimum, like "$75". */
  minimum?: string;
  proof?: Proof;
  uses?: string;
  /** The amount, set large on its coupon. */
  headline: string;
  /** The one condition that decides whether it applies. */
  condition: string;
  /** Each amount and what earns it, where the discount comes in steps. */
  steps?: [amount: string, condition: string][];
  /** Only what could rule someone out: who it's for, what it leaves out, and an end that's close. */
  facts?: { kind: 'who' | 'not' | 'ends'; text: string }[];
  trust: Trust;
  /** "Not published" is always one of them, so a gap never reads as a yes. */
  terms: [term: string, answer: string][];
  results: Result[];
  ifRefused: string;
  /** Where the terms came from. */
  source?: { label: string; url?: string };
  tryNext?: { id: string; code: string };
  /** For a code that only covers styles with a label on the store's own pages. */
  label?: { stylesUrl: string; example: LabeledExample };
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
  questions?: { question: string; answer: string }[];
  /** For a store without codes, how the ones people send in did. */
  tried?: Result[];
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
/** Whether any of its codes are in this prototype. */
export const hasCodes = (domain: string) =>
  Object.hasOwn(STORES, domain) && STORES[domain]!.codes.length > 0;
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

export const PROOF_LABEL: Record<ProofSource, string> = {
  test: 'Checkout tested',
  user: 'Community verified',
  shopper: 'Shopper reported success',
};

/** Conditions that can rule someone out are set apart from the ones that only inform. */
export const isRestriction = (tag: string) =>
  /only|\+ |first$|^Select |^Excludes|student|military|members/i.test(tag);
