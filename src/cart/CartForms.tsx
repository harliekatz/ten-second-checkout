/** What each store is asked. Only what changes the answer. */
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { DollarField } from '@/components/DollarField';
import type { Cents } from '@/lib/money';
import type { CrocsCart, PartialCart, StoreCart, VistaPrintCart } from './matchCodes';
import { OwnPicture } from './OwnPicture';

export interface FormProps {
  known: PartialCart;
  onSubmit: (cart: StoreCart) => void;
}

/** Shows what's missing after the first try, and moves the keyboard to it. */
function useSubmit(isComplete: boolean, submit: () => void) {
  const form = useRef<HTMLFormElement>(null);
  const [tried, setTried] = useState(false);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (isComplete) submit();
    else
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLElement>('input[aria-invalid="true"], [aria-invalid="true"] input')
          ?.focus(),
      );
  };
  return { form, tried, onSubmit };
}

function Choices<T extends string | number>({
  legend,
  options,
  value,
  invalid,
  hint,
  onChange,
}: {
  legend: string;
  options: readonly (readonly [T, string])[];
  value?: T;
  invalid: boolean;
  hint?: ReactNode;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset
      role="radiogroup"
      aria-invalid={invalid}
      aria-describedby={hint ? `${id}-hint` : undefined}
    >
      <legend>{legend}</legend>
      <div className="many">
        {options.map(([option, label]) => (
          <label key={option}>
            <input
              type="radio"
              name={id}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${id}-hint`} className={invalid ? 'err' : 'hint'}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}

const PRODUCT_COUNTS = [
  [1, '1'],
  [2, '2'],
  [3, '3 or more'],
] as const;

export function VistaPrintForm({
  known,
  picture,
  onSubmit,
  onTrySample,
}: FormProps & { picture?: File; onTrySample: () => void }) {
  const [products, setProducts] = useState<VistaPrintCart['products'] | undefined>(known.products);
  const [subtotal, setSubtotal] = useState<Cents | undefined>(known.subtotal);
  const [savings, setSavings] = useState<Cents | undefined>(known.savings);
  const savingsTooHigh = !!subtotal && !!savings && savings >= subtotal;
  const { form, tried, ...handlers } = useSubmit(
    !!products && !!subtotal && !savingsTooHigh && !Number.isNaN(savings),
    () =>
      onSubmit({
        store: 'vistaprint.com',
        products: products!,
        subtotal: subtotal!,
        savings: savings || undefined,
      }),
  );
  const missingCount = tried && !products;
  return (
    <div className="check" data-alone={!picture || undefined}>
      {picture && <OwnPicture file={picture} />}
      <form ref={form} noValidate {...handlers}>
        <Choices
          legend="Different products"
          options={PRODUCT_COUNTS}
          value={products}
          invalid={missingCount}
          hint={missingCount ? 'Choose a number.' : 'Fifty of the same item count as one.'}
          onChange={setProducts}
        />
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
                savingsTooHigh
                  ? 'Savings should be less than the subtotal.'
                  : tried && Number.isNaN(savings)
                    ? 'Enter an amount, like 42.50.'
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
          {!picture && (
            <button type="button" className="t" onClick={onTrySample}>
              Try a sample cart
            </button>
          )}
        </p>
      </form>
    </div>
  );
}

const ON_SALE = [
  ['none', 'No'],
  ['some', 'Some of it'],
  ['all', 'All of it'],
] as const;

export function CrocsForm({ known, onSubmit }: FormProps) {
  const [subtotal, setSubtotal] = useState<Cents | undefined>(known.subtotal);
  const [onSale, setOnSale] = useState<CrocsCart['onSale'] | undefined>(known.onSale);
  const [fullPrice, setFullPrice] = useState<Cents | undefined>(known.fullPrice);
  const tooHigh = !!subtotal && !!fullPrice && fullPrice > subtotal;
  const { form, tried, ...handlers } = useSubmit(
    !!subtotal && !!onSale && (onSale !== 'some' || (!!fullPrice && !tooHigh)),
    () =>
      onSubmit({
        store: 'crocs.com',
        subtotal: subtotal!,
        onSale: onSale!,
        fullPrice: onSale === 'some' ? fullPrice : undefined,
      }),
  );
  return (
    <form ref={form} className="cart-form" noValidate {...handlers}>
      <div>
        <DollarField
          label="Cart total before shipping"
          value={subtotal}
          error={tried && !subtotal ? 'Add your cart’s total.' : undefined}
          onChange={setSubtotal}
        />
      </div>
      <Choices
        legend="Is anything on sale?"
        options={ON_SALE}
        value={onSale}
        invalid={tried && !onSale}
        hint={tried && !onSale && 'Choose one.'}
        onChange={setOnSale}
      />
      {onSale === 'some' && (
        <div>
          <DollarField
            label="Full-price items add up to"
            value={fullPrice}
            error={
              tooHigh
                ? 'This should be less than the total.'
                : tried && !fullPrice
                  ? 'Add the full-price part.'
                  : undefined
            }
            onChange={setFullPrice}
          />
        </div>
      )}
      <button type="submit" className="btn">
        Compare codes
      </button>
    </form>
  );
}

export function SubtotalForm({
  store,
  known,
  onSubmit,
}: FormProps & { store: 'doordash.com' | 'adidas.com' }) {
  const [subtotal, setSubtotal] = useState<Cents | undefined>(known.subtotal);
  const { form, tried, ...handlers } = useSubmit(!!subtotal, () =>
    onSubmit({ store, subtotal: subtotal! }),
  );
  const isDoorDash = store === 'doordash.com';
  return (
    <form ref={form} className="cart-form" noValidate {...handlers}>
      <div>
        <DollarField
          label={isDoorDash ? 'Subtotal before fees' : 'Subtotal before shipping'}
          value={subtotal}
          error={
            tried && !subtotal ? `Add your ${isDoorDash ? 'cart' : 'bag'}’s subtotal.` : undefined
          }
          onChange={setSubtotal}
        />
      </div>
      <button type="submit" className="btn">
        Compare codes
      </button>
    </form>
  );
}
