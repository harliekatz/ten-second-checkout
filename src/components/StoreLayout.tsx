/** The layout of a store page: its codes, and beside them the store's logo and what someone might want to look up. On a phone that column goes under the codes. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Sale, StoreOffers } from '@/data/offers';
import { track, trackStoreLink } from '@/lib/events';
import { Footer, Header } from './Layout';
import { ExternalIcon } from './OfferParts';
import { StoreLogo } from './StoreLogo';

export function StoreLayout({
  domain,
  store,
  onMatch,
  status,
  children,
}: {
  domain: string;
  store: StoreOffers;
  /** Offered in the column where a store has several codes to choose from. */
  onMatch?: () => void;
  /** What a screen reader hears after a copy. */
  status?: string;
  children: ReactNode;
}) {
  const { name, cart, questions } = store;
  useEffect(() => {
    document.title = `${name} promo codes | SimplyCodes`;
    track('view', undefined, domain);
  }, [name, domain]);
  return (
    <>
      <Header />
      <main id="main" className="wrap store" data-codes="">
        <div className="columns">
          <div className="columns-main">
            <h1 className="store-title" tabIndex={-1}>
              <TitleLogo domain={domain} />
              <span>
                <b>{name}</b> promo codes
              </span>
            </h1>
            {children}
            {questions && (
              <section className="asked" aria-labelledby="asked">
                <h2 id="asked">Checkout questions</h2>
                {questions.map(({ question, answer }) => (
                  <details key={question}>
                    <summary>
                      {question}
                      <CaretDown size={14} weight="bold" aria-hidden="true" />
                    </summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </section>
            )}
          </div>
          <aside className="rail" aria-label={`Help with ${name} codes`}>
            <div className="rail-logo" aria-hidden="true">
              <TitleLogo domain={domain} />
            </div>
            {cart && (
              <section>
                <ul className="helps">
                  <li>
                    <HowToUse store={name} cart={cart.label} />
                  </li>
                  {onMatch && (
                    <li>
                      <button type="button" className="match" onClick={onMatch}>
                        Match a code to my cart
                      </button>
                    </li>
                  )}
                </ul>
              </section>
            )}
          </aside>
        </div>
        <p className="sr" role="status">
          {status}
        </p>
      </main>
      <Footer hideDate />
    </>
  );
}

/** Its name is always written beside it, so it has none of its own. */
const TitleLogo = ({ domain }: { domain: string }) =>
  domain === 'nike.com' ? (
    <img className="logo" src="/logos/nike-wide.webp" alt="" width={146} height={80} />
  ) : (
    <StoreLogo name="" domain={domain} eager />
  );

function HowToUse({ store, cart }: { store: string; cart: string }) {
  const [open, setOpen] = useState(false);
  const stepsId = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={stepsId}
        onClick={() => setOpen(!open)}
      >
        How to use a code
        <CaretDown size={14} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <ol id={stepsId}>
          <li>
            Press the code. It copies and opens your {store} {cart}.
          </li>
          <li>Paste it in the promo code box and apply it.</li>
          <li>Check that your total went down before you pay.</li>
        </ol>
      )}
    </>
  );
}

const upperFirst = (s: string) => s[0].toUpperCase() + s.slice(1);
const lowerFirst = (s: string) => s[0].toLowerCase() + s.slice(1);

/** "Sale styles, members only" */
const describeSale = ({ scope, tags }: Sale) =>
  [scope && upperFirst(scope), ...tags.filter((tag) => tag !== 'No code needed')]
    .filter((part) => part !== undefined)
    .map((part, i) => (i ? lowerFirst(part) : part))
    .join(', ');

/** What the store takes off without a code. Set larger where there's no code to give. */
export const OtherWaysToSave = ({
  title = 'Other ways to save',
  sales,
  large,
}: {
  title?: string;
  sales: Sale[];
  large?: boolean;
}) => (
  <section className="others" aria-labelledby="others" data-large={large || undefined}>
    <h2 id="others">{title}</h2>
    <ul>
      {sales.map((sale) => (
        <li key={sale.amount + sale.url}>
          <a
            href={sale.url}
            target="_blank"
            rel="noopener"
            onClick={() => trackStoreLink(sale.url)}
          >
            <b>{sale.amount}</b>
            <span>{describeSale(sale)}</span>
            <i>
              {sale.action}
              <ExternalIcon />
            </i>
          </a>
        </li>
      ))}
    </ul>
  </section>
);
