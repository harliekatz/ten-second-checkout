/** The stores with a page of codes, and what each page says. The content is in offers.json. Only the parts that decide something are here. */
import type { Cents } from '@/lib/money';
import raw from './offers.json';

export interface CartLink {
  /** What the store calls it: cart, bag or basket. */
  label: string;
  url: string;
  /** For a store whose cart has no address of its own. */
  opens?: string;
}

/** What an order or a shopper needs. The filters ask about these. */
export interface Needs {
  minimum?: Cents;
  member?: boolean;
  newCustomer?: boolean;
}

export interface Code {
  code: string;
  /** Made up for this prototype. */
  example?: boolean;
  title: string;
  /** "20% off", "Up to $55 off" or "Free shipping". */
  amount: string;
  /** The same as a range, like "15-25% off", where "up to" leaves something out. For the homepage, which has no title beside it. */
  range?: string;
  /** An example at every store. The codes are in this order. */
  timesUsed: number;
  /** verified: a shopper or community member said it worked. used: someone tried it, result unknown. listed: neither. */
  status: 'verified' | 'used' | 'listed';
  /** The day that happened, or for a listed code the day it was seen on the store's page. */
  on?: string;
  /** The conditions shown on the card. */
  limits?: string[];
  needs?: Needs;
  ends?: string;
  /** What "See details" adds. */
  details: [term: string, text: string][];
}

export interface Deal {
  saves: string;
  action: string;
  who?: string;
  url: string;
}

export interface Review {
  stars: number;
  text: string;
  author: string;
  on: string;
}

export interface Store {
  name: string;
  cart?: CartLink;
  codes: Code[];
  /** What's true of the whole store. */
  terms: string[];
  /** Savings that don't need a code. */
  deals: Deal[];
  /** Examples, and the page says so. */
  reviews: Review[];
}

/** Made without a prototype, so an address like /store/constructor finds nothing. */
export const STORES: Record<string, Store | undefined> = Object.assign(
  Object.create(null),
  raw.stores,
);
/** The day everything on these pages is true of. */
export const AS_OF = raw.asOf;
const AS_OF_YEAR = AS_OF.slice(-4);

export const isVerified = (code: Code) => code.status === 'verified';

/** Verified codes first. Within each group the most used comes first, as in offers.json. */
export const verifiedFirst = (codes: Code[]) => [
  ...codes.filter(isVerified),
  ...codes.filter((code) => !isVerified(code)),
];

/** A discount that grows with the order, like "$15 off $100, $30 off $150". */
export const hasSteps = ({ title }: Code) => (title.match(/ off /g) ?? []).length > 1;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whether a code's last day has passed. */
export function hasEnded({ ends }: Code, now = new Date()) {
  if (!ends) return false;
  const lastDay = new Date(/\d{4}/.test(ends) ? ends : `${ends}, ${AS_OF_YEAR}`);
  return lastDay < startOfDay(now);
}

/** 6.1K, or 860. */
export const formatCount = (count: number) =>
  count < 1000 ? `${count}` : `${(count / 1000).toFixed(1)}K`;
