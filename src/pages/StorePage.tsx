/**
 * A store page, built around three questions: what's the discount, does it apply to my purchase, and how do I use it.
 * Codes come first, with the one that worked most recently at the top. The store's own sales come after them, and a row of codes from other stores ends the page.
 * The page never guesses which code fits someone. A cart comparison does that, and only when they ask.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { setDraft } from '@/cart/draft';
import { CartPanel } from '@/cart/CartPanel';
import { useStoreCart } from '@/cart/useStoreCart';
import { Coupon, EligibilityLists, MinorCodeRows, SaleRows } from '@/components/Coupon';
import { Footer, Header } from '@/components/Layout';
import { ExternalIcon } from '@/components/OfferParts';
import { OutcomePrompt } from '@/components/OutcomePrompt';
import { RedeemCode } from '@/components/RedeemCode';
import { StoreColumns } from '@/components/StoreColumns';
import { CodesElsewhere, NoCodes, StoreHeading } from '@/components/StorePageParts';
import { STORES, type Code, type MinorCode } from '@/data/offers';
import { countCodes } from '@/data/stores';
import { describeCopy } from '@/hooks/useCopyCode';
import { openSections, returningVisit, useRestorePlace } from '@/hooks/useReturn';
import { useStoreVisit, type StoreVisit } from '@/hooks/useStoreVisit';
import { track, trackStoreLink } from '@/lib/events';
import { reviewStates } from '@/lib/reviewStates';

/** Stores with a full record. The rest use ListedStorePage. */
export const hasFullRecord = (domain: string) =>
  domain === 'nike.com' || domain === 'vistaprint.com';

export function StorePage({ domain }: { domain: string }) {
  useRestorePlace();
  const store = STORES[domain]!;
  const cart = store.cart!;
  const visit = useStoreVisit(domain);
  const cartPanel = useStoreCart(domain);
  const [openDetails, setOpenDetails] = useState(() => returningVisit()?.details ?? null);
  const canCompare = domain === 'vistaprint.com';
  const none = reviewStates.noCodes();
  const { held } = visit;

  useEffect(() => {
    document.title = `${store.name} promo codes | SimplyCodes`;
    track('view', undefined, domain);
  }, [store, domain]);
  useEffect(() => {
    openSections.details = openDetails;
  }, [openDetails]);
  useEffect(
    () => () => {
      openSections.details = null;
      openSections.allCodes = false;
    },
    [domain],
  );

  const redeem = (offer: Code | MinorCode, describe: string) => (
    <RedeemCode
      code={offer.code}
      describe={describe}
      store={store.name}
      cart={cart}
      copyState={visit.copyStateOf(offer.id)}
      onRedeem={() => visit.copyAndGo(offer)}
      onOpenCart={visit.openCart}
    />
  );
  const redeemCode = (offer: Code) => redeem(offer, `${offer.amount} ${offer.scope}`);
  const compare = () => setDraft({ from: 'typed', store: domain });
  const outcome = <OutcomePrompt visit={visit} onCompare={compare} />;
  const toggle = (id: string) => {
    if (openDetails !== id) track('details_opened', id);
    setOpenDetails(openDetails === id ? null : id);
  };
  const panel = cartPanel.open && (
    <CartPanel
      domain={domain}
      name={store.name}
      codes={none ? [] : store.codes}
      onClose={cartPanel.close}
      redeem={redeemCode}
      redeemBest={
        canCompare && !none
          ? (code, describe) =>
              redeem(
                store.codes.find((c) => c.code === code)!,
                describe,
              )
          : undefined
      }
    />
  );

  return (
    <>
      <Header />
      <main id="main" className="wrap store" data-side="">
        <StoreColumns
          name={store.name}
          domain={domain}
          hideCodes={none}
          heading={
            <StoreHeading
              name={store.name}
              domain={domain}
              summary={!none && countCodes(store.codes.length + store.moreCodes.length)}
            />
          }
        >
          {panel}
          {none ? (
            <NoCodes body="It’s fine to check out without one." asOf="Dec 22" />
          ) : (
            <>
              {canCompare && !cartPanel.open && (
                <p className="sale">
                  Already on sale? A code replaces the sale price, so your total can go up.{' '}
                  <button type="button" className="t" onClick={compare}>
                    Compare my cart
                  </button>
                </p>
              )}
              <h2 className="sr" id="codes-title">
                {store.name} codes
              </h2>
              <ul className="cpns" id="codes" aria-labelledby="codes-title">
                {store.codes.map((offer, i) => (
                  <Coupon
                    key={offer.id}
                    id={`offer-${offer.id}`}
                    store={store.name}
                    offer={offer}
                    top={i === 0}
                    refused={canCompare && visit.isRefused(offer.id)}
                    redeem={redeemCode(offer)}
                    details={{
                      open: openDetails === offer.id,
                      toggle: () => toggle(offer.id),
                      content: <OfferDetails offer={offer} visit={visit} />,
                    }}
                    after={held?.id === offer.id && outcome}
                  />
                ))}
              </ul>
              <SaleRows store={store.name} sales={store.sales} />
              {store.moreCodes.length > 0 && (
                <MoreCodes
                  store={store.name}
                  codes={store.moreCodes}
                  visit={visit}
                  redeem={redeem}
                  outcome={outcome}
                />
              )}
            </>
          )}
        </StoreColumns>
        <CodesElsewhere domain={domain} />
        <p className="sr" role="status">
          {held && visit.copy !== 'idle' && describeCopy({ code: held.code, state: visit.copy })}
        </p>
      </main>
      <Footer />
    </>
  );
}

function OfferDetails({ offer, visit }: { offer: Code; visit: StoreVisit }) {
  const { eligibility, source } = offer;
  // For someone who took the code and used a store tab they already had open.
  const canReport = visit.held?.id === offer.id && !visit.asking && !visit.outcome;
  return (
    <>
      <EligibilityLists is={eligibility} />
      <p>
        {source && (
          <span>
            {!eligibility.ends && 'No end date given. '}From{' '}
            {source.url ? (
              <a
                href={source.url}
                target="_blank"
                rel="noopener"
                onClick={() => trackStoreLink(source.url!)}
              >
                {source.label}
                <ExternalIcon />
              </a>
            ) : (
              source.label
            )}
          </span>
        )}
        {canReport && (
          <button type="button" className="t" onClick={visit.ask}>
            Report your result
          </button>
        )}
      </p>
    </>
  );
}

const FIRST_SHOWN = 6;

function MoreCodes({
  store,
  codes,
  visit,
  redeem,
  outcome,
}: {
  store: string;
  codes: MinorCode[];
  visit: StoreVisit;
  redeem: (offer: MinorCode, describe: string) => ReactNode;
  outcome: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [expanded, setExpanded] = useState(() => !!returningVisit()?.allCodes);
  // A code they already took is never hidden.
  const heldIsHidden = codes.findIndex((c) => c.id === visit.held?.id) >= FIRST_SHOWN;
  const all = expanded || heldIsHidden;
  useEffect(() => {
    openSections.allCodes = all;
  }, [all]);
  const showAll = () => {
    // The button disappears, so the keyboard moves to the first new code in the same step.
    flushSync(() => setExpanded(true));
    list.current
      ?.querySelectorAll<HTMLElement>('.act')
      [FIRST_SHOWN]?.focus({ preventScroll: true });
  };
  return (
    <section className="more-codes" aria-labelledby="more">
      <h2 id="more">
        {codes.length} more {store} codes
      </h2>
      <MinorCodeRows
        listRef={list}
        codes={all ? codes : codes.slice(0, FIRST_SHOWN)}
        isRefused={visit.isRefused}
        redeem={(o) => redeem(o, `${o.amount}. ${o.tags?.join(', ') ?? o.note}`)}
        after={(o) => visit.held?.id === o.id && outcome}
      />
      {!all && codes.length > FIRST_SHOWN && (
        <button type="button" className="btn line" onClick={showAll}>
          View {codes.length - FIRST_SHOWN} more
        </button>
      )}
    </section>
  );
}
