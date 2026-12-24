/** Stores without a full record. Sephora and Crocs show the codes with sourced conditions. Any other says its codes aren't here and shows the stores that have some. Nothing is made up. */
import { useEffect, useState } from 'react';
import { CartPanel } from '@/cart/CartPanel';
import { useStoreCart } from '@/cart/useStoreCart';
import { Coupon, EligibilityLists, SaleRows } from '@/components/Coupon';
import { Footer, Header } from '@/components/Layout';
import { RedeemCode } from '@/components/RedeemCode';
import { StoreColumns } from '@/components/StoreColumns';
import { CodesElsewhere, StoreHeading } from '@/components/StorePageParts';
import { StoreTile } from '@/components/StoreTile';
import { STORES, type Code } from '@/data/offers';
import {
  countCodes,
  loadStores,
  loadedStores,
  storesWithCodes,
  type StoreEntry,
} from '@/data/stores';
import { describeCopy, useCopyCode } from '@/hooks/useCopyCode';
import { openSections, returningVisit, useRestorePlace } from '@/hooks/useReturn';
import { track } from '@/lib/events';
import { Link, routes } from '@/lib/router';

const findEntry = (domain: string) => loadedStores().find((s) => s.domain === domain);

export function ListedStorePage({ domain }: { domain: string }) {
  useRestorePlace();
  /** undefined while the full list is loading, null when the store isn't in it. */
  const [entry, setEntry] = useState<StoreEntry | null | undefined>(() => findEntry(domain));
  const { result, stateOf, copyAndGo } = useCopyCode();
  const cartPanel = useStoreCart(domain);
  const [openDetails, setOpenDetails] = useState(() => returningVisit()?.details ?? null);
  const { codes = [], sales = [], cart } = STORES[domain] ?? {};

  useEffect(() => {
    void loadStores().then(() => setEntry(findEntry(domain) ?? null));
    track('view', undefined, domain);
  }, [domain]);
  useEffect(() => {
    document.title = `${entry?.name ?? domain} promo codes | SimplyCodes`;
  }, [entry, domain]);
  useEffect(() => {
    openSections.details = openDetails;
    return () => {
      openSections.details = null;
    };
  }, [openDetails]);

  const redeem = (offer: Code) =>
    entry &&
    cart && (
      <RedeemCode
        code={offer.code}
        describe={`${offer.amount} ${offer.scope}`}
        store={entry.name}
        cart={cart}
        copyState={stateOf(offer.code)}
        onRedeem={() => copyAndGo(offer.code)}
      />
    );
  const toggle = (id: string) => {
    if (openDetails !== id) track('details_opened', id);
    setOpenDetails(openDetails === id ? null : id);
  };

  return (
    <>
      <Header />
      <main id="main" className="wrap store" data-side="">
        {entry === undefined && <p role="status">Looking for {domain}…</p>}
        {entry === null && (
          <>
            <h1 tabIndex={-1}>We can’t find {domain}.</h1>
            <p className="lead">Check the spelling, or look through the list of stores.</p>
            <p>
              <Link className="btn" to={routes.stores()}>
                Browse all stores
              </Link>
            </p>
          </>
        )}
        {entry && (
          <>
            <StoreColumns
              name={entry.name}
              domain={domain}
              heading={
                <StoreHeading
                  name={entry.name}
                  domain={domain}
                  summary={
                    codes.length
                      ? `${codes.length} of ${countCodes(entry.count)}`
                      : countCodes(entry.count)
                  }
                />
              }
            >
              {cartPanel.open && (
                <CartPanel
                  domain={domain}
                  name={entry.name}
                  codes={codes}
                  onClose={cartPanel.close}
                  redeem={redeem}
                />
              )}
              {codes.length > 0 ? (
                <>
                  <h2 className="sr" id="codes-title">
                    {entry.name} codes
                  </h2>
                  <ul className="cpns" id="codes" aria-labelledby="codes-title">
                    {codes.map((offer, i) => (
                      <Coupon
                        key={offer.id}
                        store={entry.name}
                        offer={offer}
                        top={i === 0}
                        redeem={redeem(offer)}
                        details={{
                          open: openDetails === offer.id,
                          toggle: () => toggle(offer.id),
                          content: (
                            <>
                              <EligibilityLists is={offer.eligibility} />
                              {!offer.eligibility.ends && <p>No end date given.</p>}
                            </>
                          ),
                        }}
                      />
                    ))}
                  </ul>
                  <SaleRows store={entry.name} sales={sales} />
                </>
              ) : (
                <p className="live">{entry.name}’s codes aren’t in this prototype.</p>
              )}
            </StoreColumns>
            {codes.length > 0 ? (
              <CodesElsewhere domain={domain} />
            ) : (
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
            )}
          </>
        )}
        <p className="sr" role="status">
          {describeCopy(result)}
        </p>
      </main>
      <Footer />
    </>
  );
}
