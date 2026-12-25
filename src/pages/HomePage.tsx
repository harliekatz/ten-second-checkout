/** Search first, then stores by category, a featured code at each store with a page here, the extension and sharing a cart, and how codes are verified in brief. */
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile';
import { EyeSlash } from '@phosphor-icons/react/dist/csr/EyeSlash';
import { MonitorArrowUp } from '@phosphor-icons/react/dist/csr/MonitorArrowUp';
import { Receipt } from '@phosphor-icons/react/dist/csr/Receipt';
import { Scan } from '@phosphor-icons/react/dist/csr/Scan';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { Tag } from '@phosphor-icons/react/dist/csr/Tag';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { canCaptureTab } from '@/cart/captureTab';
import { UploadAnyCart } from '@/cart/UploadCart';
import { IconList, type IconPoint } from '@/components/IconList';
import { AddToChrome, Footer, Header } from '@/components/Layout';
import { StoreLogo } from '@/components/StoreLogo';
import { StoreSearch } from '@/components/StoreSearch';
import { StoreTile } from '@/components/StoreTile';
import { Scale, VERIFIED_MEANS } from '@/components/Verification';
import { CATEGORIES, categoryName } from '@/data/categories';
import { STORES, verifiedFirst } from '@/data/offers';
import {
  MAIN_STORES,
  POPULAR_STORES,
  knownStoresFirst,
  loadStores,
  type StoreEntry,
} from '@/data/stores';
import { PhoneHero } from '@/hero/PhoneHero';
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
          <p className="after">
            <b>Tired of promo codes that fail at checkout?</b>Most coupon sites don’t test theirs.
            SimplyCodes verifies codes in real store carts.
          </p>
          <StoreSearch />
          <UploadAnyCart className="up-t share-line">
            <MonitorArrowUp size={18} weight="bold" aria-hidden="true" />
            <span>
              <u>Upload cart</u> for personalized codes
            </span>
          </UploadAnyCart>
        </PhoneHero>
        <PopularStores />
        <FeaturedCodes />
        <ExtensionAndCart />
        <VerificationInBrief />
      </main>
      <Footer />
    </>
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

/** The top pick at each store with a page here. No code: that's on the store's page, with its conditions. */
const FEATURED = MAIN_STORES.map(({ domain, name }) => {
  const [topPick] = verifiedFirst(STORES[domain]!.codes);
  return { domain, name, amount: topPick.range ?? topPick.amount };
});

const FeaturedCodes = () => (
  <section className="wrap featured" aria-labelledby="featured">
    <h2 id="featured">Featured codes</h2>
    <ul>
      {FEATURED.map(({ domain, name, amount }) => (
        <li key={domain}>
          <Link
            className="featured-link"
            to={routes.store(domain)}
            aria-label={`${name}, ${amount}. See ${name} codes`}
          >
            <StoreLogo name="" domain={domain} scale={0.8} eager />
            <b>{amount}</b>
            <ArrowRight size={22} weight="bold" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** From SimplyCodes' own pages, read Dec 24, 2026. */
const EXTENSION_POINTS: readonly IconPoint[] = [
  [SealCheck, 'Tests codes for you', 'In the background, while you’re at checkout.'],
  [Receipt, 'Shows the math', 'What each item comes to, and your new total.'],
  [EyeSlash, 'Keeps your browsing private', 'It doesn’t track your browsing history.'],
];
const CART_POINTS: readonly IconPoint[] = [
  [Scan, 'Reads your cart', 'Items, quantities and the total, from one picture.'],
  [Tag, 'Compares the codes', 'What each one takes off, and your new total.'],
  [DeviceMobile, 'Stays on your device', 'The picture of your cart is never sent to us.'],
];

/** Each has the same four rows, and the rows line up across the two. */
const Feature = ({
  id,
  title,
  lead,
  points,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  points: readonly IconPoint[];
  children: ReactNode;
}) => (
  <section className="feature" aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <p className="lead">{lead}</p>
    <IconList points={points} size={24} />
    <div className="feature-action">{children}</div>
  </section>
);

const ExtensionAndCart = () => (
  <div className="wrap features">
    <Feature
      id="extension"
      title="Add our extension for codes at checkout"
      lead="It’s free and sits in your browser’s toolbar. At a store’s cart, it finds the code that saves you the most."
      points={EXTENSION_POINTS}
    >
      <AddToChrome otherwise={<p className="computer-only">Works in Chrome on a computer.</p>} />
    </Feature>
    <Feature
      id="scan-cart"
      title="Scan your cart for personalized codes"
      lead={`${canCaptureTab ? 'Share your cart’s tab or upload a screenshot' : 'Upload a screenshot of your cart'}. We recommend the code that saves you the most on what’s in it.`}
      points={CART_POINTS}
    >
      <UploadAnyCart className="btn">
        <MonitorArrowUp size={20} weight="bold" aria-hidden="true" />
        Upload cart
      </UploadAnyCart>
    </Feature>
  </div>
);

const VerificationInBrief = () => (
  <section className="wrap verify-brief" aria-labelledby="verify-title">
    <div>
      <h2 id="verify-title">How codes are verified</h2>
      <p className="lead">{VERIFIED_MEANS}</p>
      <Link className="verify-link" to={`${routes.about}#verify`}>
        How we check a code
        <ArrowRight size={18} weight="bold" aria-hidden="true" />
      </Link>
    </div>
    <Scale />
  </section>
);
