/** Search first, then six featured codes, then stores by category, then how codes get verified. */
import { useEffect, useMemo, useState } from 'react';
import { CopyStrip } from '@/components/CopyStrip';
import { ExtensionPromo, Footer, Header } from '@/components/Layout';
import { ProofMark } from '@/components/OfferParts';
import { ScreenshotUpload } from '@/components/ScreenshotUpload';
import { StoreSearch } from '@/components/StoreSearch';
import { StoreTile } from '@/components/StoreTile';
import { CATEGORIES, categoryName } from '@/data/categories';
import { FEATURED_CODES, PROOF_LABEL, type ProofSource } from '@/data/offers';
import { POPULAR_STORES, knownStoresFirst, loadStores, type StoreEntry } from '@/data/stores';
import { PhoneHero } from '@/hero/PhoneHero';
import { describeCopy, useCopyCode } from '@/hooks/useCopyCode';
import { Link, routes } from '@/lib/router';

export function HomePage() {
  useEffect(() => {
    document.title = 'SimplyCodes: promo codes, checked in real carts';
  }, []);
  return (
    <>
      <Header hideSearch />
      <main id="main" className="home">
        <PhoneHero>
          <h1>
            <span>Verified codes that</span>{' '}
            <span>
              <i>SIMPLY</i> work.
            </span>
          </h1>
          <p>Tired of promo codes that fail at checkout?</p>
          <StoreSearch />
          <ScreenshotUpload quiet />
        </PhoneHero>
        <FeaturedCodes />
        <PopularStores />
        <HowCodesAreVerified />
      </main>
      <Footer />
    </>
  );
}

function FeaturedCodes() {
  const { result, stateOf, copyOnly } = useCopyCode();
  return (
    <section className="wrap offers" aria-labelledby="featured">
      <h2 id="featured">Featured codes</h2>
      <ul className="strips">
        {FEATURED_CODES.map((offer) => (
          <CopyStrip
            key={offer.code}
            offer={offer}
            copyState={stateOf(offer.code)}
            onCopy={() => copyOnly(offer.code)}
          />
        ))}
      </ul>
      <p className="sr" role="status">
        {describeCopy(result)}
      </p>
    </section>
  );
}

/** SimplyCodes' own count, from simplycodes.com/stores. */
const STORE_COUNT = '61,928';
/** The ones most people shop. The rest are in the header's menu and on the stores page. */
const MAIN_CATEGORIES = CATEGORIES.slice(0, 8);
const TILES = 12;

function PopularStores() {
  const [category, setCategory] = useState('');
  const [all, setAll] = useState<StoreEntry[] | null>(null);
  const choose = (next: string) => {
    setCategory(next);
    if (next && !all) void loadStores().then(setAll);
  };
  const stores = useMemo(
    () =>
      category
        ? knownStoresFirst((all ?? []).filter((s) => s.category === category)).slice(0, TILES)
        : POPULAR_STORES,
    [category, all],
  );
  const name = categoryName(category);
  return (
    <section className="wrap popular" aria-labelledby="popular">
      <h2 id="popular">{category ? `${name} stores` : `${STORE_COUNT} stores`}</h2>
      <div className="chips" role="group" aria-label="Filter stores by category">
        <button type="button" aria-pressed={!category} onClick={() => choose('')}>
          Popular
        </button>
        {MAIN_CATEGORIES.map(([id, label]) => (
          <button type="button" key={id} aria-pressed={category === id} onClick={() => choose(id)}>
            {label}
          </button>
        ))}
      </div>
      <label className="chips-sel">
        <span>Category</span>
        <select value={category} onChange={(e) => choose(e.target.value)}>
          <option value="">Popular</option>
          {MAIN_CATEGORIES.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <ul className="tiles" aria-live="polite" aria-busy={!!category && !all}>
        {stores.map((store) => (
          <li key={store.domain}>
            <StoreTile store={store} eager />
          </li>
        ))}
      </ul>
      <Link className="btn line" to={routes.stores(category || undefined)}>
        {category ? `Browse all ${name.toLowerCase()} stores` : 'Browse all stores'}
      </Link>
    </section>
  );
}

/** Published by SimplyCodes about itself. */
const SCALE = [
  ['607K+', 'checkout tests a month'],
  ['71K+', 'shopper receipts a week'],
  ['648,507', 'stores tracked'],
];

/** The same marks the coupons use, so nothing here promises a checkout test where a store page shows a shopper's report. */
const MARKS: [ProofSource, string][] = [
  ['test', 'We add an item to the store’s cart, apply the code and check that the total drops.'],
  [
    'user',
    'A community member checked the code and marked it as working. No single report decides.',
  ],
  [
    'shopper',
    'A shopper said it worked on their own order. Our desktop extension also sees which codes work at checkout.',
  ],
];

const RULES = [
  [
    'How codes are ordered',
    'By whether they work, how recent the check is and how much they save.',
  ],
  [
    'Who pays us',
    'The store, when you buy. It’s never added to your price and never changes the order. Stores can’t pay to promote or hide a code.',
  ],
  [
    'What we can’t check',
    'Your own cart. Sale items, order minimums and members-only rules can still stop a code, so read its conditions first.',
  ],
];

const HowCodesAreVerified = () => (
  <section className="wrap proof" id="verify" aria-labelledby="verify-title">
    <div>
      <h2 id="verify-title">How codes are verified</h2>
      <p className="lead">
        A code is verified when a store’s checkout accepts it and the total goes down. When it stops
        working, it loses the mark.
      </p>
      <ul className="scale">
        {SCALE.map(([number, label]) => (
          <li className="fact" key={number}>
            <b>{number}</b>
            {label}
          </li>
        ))}
      </ul>
    </div>
    <dl className="know">
      {MARKS.map(([by, meaning]) => (
        <div key={by} data-by={by}>
          <dt>
            <ProofMark by={by} />
            {PROOF_LABEL[by]}
          </dt>
          <dd>{meaning}</dd>
        </div>
      ))}
      {RULES.map(([title, text], i) => (
        <div key={title} data-first={i === 0 || undefined}>
          <dt>{title}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
    <ExtensionPromo />
  </section>
);
