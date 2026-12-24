/** Any other store in the list. It says the store's codes aren't here, and shows the stores that have some. */
import { useEffect, useState } from 'react';
import { CartPanel } from '@/cart/CartPanel';
import { useStoreCart } from '@/cart/useStoreCart';
import { Footer, Header } from '@/components/Layout';
import { ScreenshotUpload } from '@/components/ScreenshotUpload';
import { StoreLogo } from '@/components/StoreLogo';
import { StoreTile } from '@/components/StoreTile';
import {
  countCodes,
  loadStores,
  loadedStores,
  storesWithCodes,
  type StoreEntry,
} from '@/data/stores';
import { useRestorePlace } from '@/hooks/useReturn';
import { track } from '@/lib/events';
import { Link, routes } from '@/lib/router';

const findEntry = (domain: string) => loadedStores().find((s) => s.domain === domain);

export function UnlistedStorePage({ domain }: { domain: string }) {
  useRestorePlace();
  /** undefined while the full list is loading, null when the store isn't in it. */
  const [entry, setEntry] = useState<StoreEntry | null | undefined>(() => findEntry(domain));
  useEffect(() => {
    void loadStores().then(() => setEntry(findEntry(domain) ?? null));
    track('view', undefined, domain);
  }, [domain]);
  useEffect(() => {
    document.title = `${entry?.name ?? domain} promo codes | SimplyCodes`;
  }, [entry, domain]);
  return (
    <>
      <Header />
      <main id="main" className="wrap store" data-side="">
        {entry ? (
          <Unlisted {...entry} />
        ) : entry === null ? (
          <>
            <h1 tabIndex={-1}>We can’t find {domain}.</h1>
            <p className="lead">Check the spelling, or look through the list of stores.</p>
            <p>
              <Link className="btn" to={routes.stores()}>
                Browse all stores
              </Link>
            </p>
          </>
        ) : (
          <p role="status">Looking for {domain}…</p>
        )}
      </main>
      <Footer />
    </>
  );
}

function Unlisted({ name, domain, count }: StoreEntry) {
  const cartPanel = useStoreCart(domain);
  return (
    <>
      <div className="beside">
        <div className="beside-main">
          <div className="who">
            <span className="who-logo">
              <StoreLogo name={name} domain={domain} />
            </span>
            <div>
              <h1 tabIndex={-1}>{name} promo codes</h1>
              <p>{countCodes(count)}</p>
            </div>
            <ScreenshotUpload store={domain} />
          </div>
          {cartPanel.open && (
            <CartPanel
              domain={domain}
              name={name}
              codes={[]}
              onClose={cartPanel.close}
              redeem={() => null}
            />
          )}
          <p className="live">{name}’s codes aren’t in this prototype.</p>
        </div>
        <aside className="rail" aria-label={`About these ${name} offers`}>
          <div className="rail-logo" aria-hidden="true">
            <StoreLogo name={name} domain={domain} />
          </div>
          <p className="rail-name">{name}</p>
          <p className="paid">When you buy through our links, we may earn a commission.</p>
        </aside>
      </div>
      <section className="near" aria-labelledby="near">
        <h2 id="near">Stores you can try</h2>
        <ul className="tiles four">
          {storesWithCodes.map((store) => (
            <li key={store.domain}>
              <StoreTile store={store} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
