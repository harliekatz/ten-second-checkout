/** The receipts on the About page, newest first. They're examples. */
export interface CheckoutReceipt {
  store: string;
  domain: string;
  /** cart: checked in a cart. shopper: a shopper's own order. new: not checked yet. removed: the total didn't drop. */
  kind: 'cart' | 'shopper' | 'new' | 'removed';
  time: string;
  /** The total before and after the code. */
  before?: number;
  after?: number;
}

export const RECEIPTS: CheckoutReceipt[] = [
  {
    store: 'Nike',
    domain: 'nike.com',
    kind: 'cart',
    time: '12:04 PM',
    before: 120_00,
    after: 90_00,
  },
  {
    store: 'Sephora',
    domain: 'sephora.com',
    kind: 'shopper',
    time: '12:03 PM',
    before: 48_00,
    after: 38_40,
  },
  { store: 'Staples', domain: 'staples.com', kind: 'removed', time: '12:03 PM' },
  {
    store: 'Crocs',
    domain: 'crocs.com',
    kind: 'cart',
    time: '12:02 PM',
    before: 112_00,
    after: 89_60,
  },
  { store: 'Ulta', domain: 'ulta.com', kind: 'new', time: '12:02 PM' },
  {
    store: 'Chewy',
    domain: 'chewy.com',
    kind: 'shopper',
    time: '12:01 PM',
    before: 86_40,
    after: 66_40,
  },
  {
    store: 'Adidas',
    domain: 'adidas.com',
    kind: 'cart',
    time: '12:01 PM',
    before: 140_00,
    after: 98_00,
  },
  {
    store: 'VistaPrint',
    domain: 'vistaprint.com',
    kind: 'cart',
    time: '12:00 PM',
    before: 118_00,
    after: 88_50,
  },
];
