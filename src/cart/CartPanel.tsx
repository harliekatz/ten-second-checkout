/**
 * A shopper's own cart, matched to a store's codes without leaving its page. It opens in place, and closing it puts the page back exactly as it was. The list of codes under it never changes.
 * A total can be worked out at VistaPrint only. At the other stores one question says which code fits (CartMatch).
 */
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { X } from '@phosphor-icons/react/dist/csr/X';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { DollarField, INVALID_AMOUNT } from '@/components/DollarField';
import type { Code } from '@/data/offers';
import { track } from '@/lib/events';
import { CartMatch } from './CartMatch';
import { formatMoney, type CartTotals, type Cents } from './compareCodes';
import { ComparisonResult } from './ComparisonResult';
import { pictureKey, setDraft, useDraft, type CartItem, type Draft } from './draft';
import { OwnScreenshot } from './OwnScreenshot';
import { SAMPLE_CARTS, type SampleCart } from './sampleCarts';

export type HeadingRef = RefObject<HTMLHeadingElement | null>;

export function CartPanel({
  domain,
  name,
  codes,
  onClose,
  redeem,
  redeemBest,
}: {
  domain: string;
  name: string;
  codes: Code[];
  onClose: () => void;
  /** The store page's own way to use a code, so one taken from here is the same as one from the list. */
  redeem: (offer: Code) => ReactNode;
  /** Set where totals can be compared. */
  redeemBest?: (code: string, describe: string) => ReactNode;
}) {
  const { draft } = useDraft();
  /** Going back over numbers that already have an answer. */
  const [editing, setEditing] = useState(false);
  const totals = editing ? undefined : draft?.totals;
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  // The button someone pressed is gone once the next step is up, so the keyboard starts again at the new heading.
  const lastStep = useRef<unknown>(null);
  useEffect(() => {
    const step = totals ?? draft;
    if (lastStep.current !== step) {
      heading.current?.focus({ preventScroll: true });
      const top = panel.current?.getBoundingClientRect().top;
      if (top !== undefined && (top < 0 || top > innerHeight * 0.6))
        panel.current?.scrollIntoView();
    }
    lastStep.current = step;
  }, [draft, totals]);

  if (!draft) return null;
  const compare = (next: CartTotals, items?: CartItem[]) => {
    setDraft({ ...draft, totals: next, items });
    track('cart_compared');
    setEditing(false);
  };
  const startOver = () => {
    setEditing(false);
    setDraft({ from: 'typed', store: domain });
  };
  const step = () => {
    if (!redeemBest)
      return (
        <CartMatch
          key={pictureKey(draft.picture)}
          domain={domain}
          name={name}
          picture={draft.picture}
          heading={heading}
          codes={codes}
          redeem={redeem}
        />
      );
    if (totals)
      return (
        <ComparisonResult
          totals={totals}
          heading={heading}
          redeem={redeemBest}
          onEdit={() => setEditing(true)}
          onStartOver={startOver}
        />
      );
    if (draft.from === 'mug' || draft.from === 'both')
      return (
        <ReviewSampleCart
          key={draft.from}
          sample={draft.from}
          draft={draft}
          heading={heading}
          onDone={compare}
          onStartOver={startOver}
        />
      );
    return (
      <EnterTotals
        key={pictureKey(draft.picture) ?? 'typed'}
        draft={draft}
        heading={heading}
        onDone={compare}
      />
    );
  };
  return (
    <section
      className="panel"
      ref={panel}
      aria-label="Codes for my cart"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <button
        type="button"
        className="ic shut"
        onClick={onClose}
        aria-label="Close and go back to the codes"
      >
        <X size={20} weight="bold" aria-hidden="true" />
      </button>
      {step()}
    </section>
  );
}

const itemError = ({ fullPrice, price }: CartItem) => {
  if (!fullPrice) return 'Add its price.';
  if (!price) return 'Add what it costs now.';
  if (price > fullPrice) return 'This should be the lower price.';
};

/** What was read from the sample, product by product. The discount they already have is the difference between the two prices, so nobody has to work it out. */
function ReviewSampleCart({
  sample,
  draft,
  heading,
  onDone,
  onStartOver,
}: {
  sample: SampleCart;
  draft: Draft;
  heading: HeadingRef;
  onDone: (totals: CartTotals, items: CartItem[]) => void;
  onStartOver: () => void;
}) {
  const { image, items: read } = SAMPLE_CARTS[sample];
  const [items, setItems] = useState(draft.items ?? read);
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const focus = (selector: string) =>
    setTimeout(() => form.current?.querySelector<HTMLElement>(selector)?.focus());

  const change = (key: number, next: Partial<CartItem>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...next } : i)));
  const remove = (key: number) => {
    setItems((list) => list.filter((i) => i.key !== key));
    focus('li .ic, .add');
  };
  const add = () => {
    const key = Math.max(-1, ...items.map((i) => i.key)) + 1;
    setItems((list) => [...list, { key, name: 'Another product' }]);
    focus('li:last-child input');
  };

  const subtotal = items.reduce((sum, i) => sum + (i.fullPrice || 0), 0);
  const now = items.reduce((sum, i) => sum + (i.price || 0), 0);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!items.length || items.some(itemError)) {
      focus('[aria-invalid="true"], .add');
      return;
    }
    const products = Math.min(3, items.length) as CartTotals['products'];
    onDone({ products, subtotal, savings: subtotal - now || undefined }, items);
  };

  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        Did we read this right?
      </h2>
      <div className="check">
        <figure>
          <img {...image} alt={image.alt} />
          <figcaption>A sample cart. Reading it is simulated.</figcaption>
        </figure>
        <form ref={form} noValidate onSubmit={submit}>
          <ul aria-label="Products we read">
            {items.map((item) => {
              const error = tried ? itemError(item) : undefined;
              return (
                <li key={item.key}>
                  <p>
                    <b>{item.name}</b>
                    {item.quantity && item.quantity > 1 && (
                      <span>{item.quantity} count as one product</span>
                    )}
                  </p>
                  <DollarField
                    label="Full price"
                    value={item.fullPrice}
                    error={item.fullPrice ? undefined : error}
                    onChange={(fullPrice) => change(item.key, { fullPrice })}
                  />
                  <DollarField
                    label="Price now"
                    value={item.price}
                    error={item.fullPrice ? error : undefined}
                    onChange={(price) => change(item.key, { price })}
                  />
                  <button
                    type="button"
                    className="ic"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => remove(item.key)}
                  >
                    <X size={16} weight="bold" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="t add" onClick={add}>
            <Plus size={14} weight="bold" aria-hidden="true" />
            Add a product
          </button>
          {tried && !items.length && (
            <p className="err" role="alert">
              Add at least one product to compare.
            </p>
          )}
          <p className="tot">
            <span>Your cart now</span>
            <b>{formatMoney(now)}</b>
            {subtotal > now && <small>{formatMoney(subtotal - now)} already off</small>}
          </p>
          <p className="row">
            <button type="submit" className="btn">
              Compare codes
            </button>
            <button type="button" className="t" onClick={onStartOver}>
              Start over
            </button>
          </p>
        </form>
      </div>
    </>
  );
}

/** With their own picture, or none, three numbers are quicker than a list of products. */
function EnterTotals({
  draft,
  heading,
  onDone,
}: {
  draft: Draft;
  heading: HeadingRef;
  onDone: (totals: CartTotals) => void;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [products, setProducts] = useState(draft.totals?.products);
  const [subtotal, setSubtotal] = useState<Cents | undefined>(draft.totals?.subtotal);
  const [savings, setSavings] = useState<Cents | undefined>(draft.totals?.savings);
  const [tried, setTried] = useState(false);
  const tooMuchSaved = !!subtotal && !!savings && savings >= subtotal;
  const unreadable = tried && Number.isNaN(savings);
  const noProducts = tried && !products;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!products || !subtotal || tooMuchSaved || Number.isNaN(savings)) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[data-invalid], [aria-invalid="true"]')?.focus(),
      );
      return;
    }
    onDone({ products, subtotal, savings });
  };
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        What does your cart say?
      </h2>
      <div className="check" data-alone={!draft.picture || undefined}>
        {draft.picture && <OwnScreenshot file={draft.picture} />}
        <form ref={form} noValidate onSubmit={submit}>
          <fieldset aria-describedby={`${id}-hint`}>
            <legend>Different products</legend>
            <div className="many">
              {([1, 2, 3] as const).map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name={`${id}-products`}
                    checked={products === n}
                    data-invalid={noProducts || undefined}
                    onChange={() => setProducts(n)}
                  />
                  <span>{n === 3 ? '3 or more' : n}</span>
                </label>
              ))}
            </div>
            <p id={`${id}-hint`} className={noProducts ? 'err' : 'hint'}>
              {noProducts ? 'Choose a number.' : 'Fifty of the same item count as one.'}
            </p>
          </fieldset>
          <div className="pair">
            <div>
              <DollarField
                label="Subtotal"
                value={subtotal}
                error={tried && !subtotal ? 'Add the subtotal from your cart.' : undefined}
                onChange={setSubtotal}
              />
              <p className="hint">Before any savings.</p>
            </div>
            <div>
              <DollarField
                label="Savings so far"
                minus
                value={savings}
                error={
                  tooMuchSaved
                    ? 'Savings should be less than the subtotal.'
                    : unreadable
                      ? INVALID_AMOUNT
                      : undefined
                }
                onChange={setSavings}
              />
              <p className="hint">Leave it empty if there are none.</p>
            </div>
          </div>
          <p className="row">
            <button type="submit" className="btn">
              Compare codes
            </button>
            {!draft.picture && (
              <button
                type="button"
                className="t"
                onClick={() => setDraft({ from: 'both', store: draft.store })}
              >
                Try a sample cart
              </button>
            )}
          </p>
        </form>
      </div>
    </>
  );
}
