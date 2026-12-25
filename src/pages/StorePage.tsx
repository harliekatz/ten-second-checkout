/** A store's page of codes. The column beside the codes becomes part of the page when there isn't room for both. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { Scan } from '@phosphor-icons/react/dist/csr/Scan';
import { useEffect } from 'react';
import { CartPanel } from '@/cart/CartPanel';
import { CartSummary } from '@/cart/CartSummary';
import { rankCodes } from '@/cart/matchCodes';
import { UploadCart } from '@/cart/UploadCart';
import { useCart } from '@/cart/useCart';
import { CodeCard } from '@/components/CodeCard';
import { CodeFilters, couldWork, useFilterAnswers } from '@/components/CodeFilters';
import { Footer, Header } from '@/components/Layout';
import { ShowCode, cancelOpeningCart } from '@/components/ShowCode';
import {
  BestDeals,
  Breadcrumb,
  JumpLinks,
  LogoTile,
  Rating,
  Reviews,
} from '@/components/StoreSections';
import { AS_OF, isVerified, verifiedFirst, type Code, type Store } from '@/data/offers';
import { describeCopy, useCopyCode } from '@/hooks/useCopyCode';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useRestorePlace } from '@/hooks/useReturn';
import { useSessionList } from '@/hooks/useSessionList';
import { track } from '@/lib/events';
import { useFeedbackAnnouncement } from '@/lib/feedback';

/** Room for the column. Also in store.css. */
const WIDE = '(min-width: 1100px)';

export function StorePage({ domain, store }: { domain: string; store: Store }) {
  const { name } = store;
  const codes = verifiedFirst(store.codes);
  const cartLabel = store.cart?.label ?? 'cart';
  const hasCodes = codes.length > 0;
  const isOnlyCode = codes.length === 1;

  const isWide = useMediaQuery(WIDE);
  const cart = useCart(domain);
  const { result, copyCode } = useCopyCode();
  const [shown, addShown] = useSessionList(`shown:${domain}`);
  const [copied, addCopied] = useSessionList(`copied:${domain}`);
  const [answers, setAnswers] = useFilterAnswers(domain);
  const feedbackAnnouncement = useFeedbackAnnouncement();
  useRestorePlace();
  useEffect(() => {
    document.title = `${name} Promo Codes and Discounts | SimplyCodes`;
    track('view', undefined, domain);
  }, [name, domain]);
  useEffect(() => cancelOpeningCart, []);

  const match = cart.step.name === 'matched' ? cart.step.match : null;
  // A cart answers for every code, so there's nothing left to filter.
  const activeAnswers = match ? {} : answers;
  const list = match
    ? rankCodes(match).flatMap((ranked) => codes.find(({ code }) => code === ranked) ?? [])
    : codes.filter((code) => couldWork(code, activeAnswers));
  const first = match ? list : list.filter(isVerified);
  const more = match ? [] : list.filter((code) => !isVerified(code));
  const offerCount = codes.filter(isVerified).length + store.deals.length;

  const card = (code: Code, i: number) => (
    <CodeCard
      key={code.code}
      code={code}
      isTopPick={!match && !isOnlyCode && i === 0 && isVerified(code)}
      isOnlyCode={isOnlyCode}
      fit={match?.codes[code.code]}
      answers={activeAnswers}
      wasCopied={copied.includes(code.code)}
    >
      <ShowCode
        code={code.code}
        title={code.title}
        storeName={name}
        cart={store.cart!}
        shown={shown.includes(code.code)}
        onShow={() => addShown(code.code)}
        onCopy={(text) => {
          const didCopy = copyCode(text);
          if (didCopy) addCopied(text);
          return didCopy;
        }}
        result={result}
      />
    </CodeCard>
  );

  const upload = hasCodes && cart.step.name === 'none' && (
    <UploadCart
      store={domain}
      className="cart-button"
      open={cart.menuOpen}
      onOpen={cart.openMenu}
      onClose={cart.closeMenu}
    >
      <Scan size={21} weight="bold" aria-hidden="true" />
      Upload cart
      <CaretDown size={13} weight="bold" aria-hidden="true" />
    </UploadCart>
  );
  const ownCart =
    cart.step.name === 'matched' ? (
      <CartSummary
        name={name}
        label={cartLabel}
        cart={cart.step.cart}
        match={cart.step.match}
        takeFocus={!cart.step.restored}
        onEdit={cart.enterByHand}
        onRemove={cart.clear}
      />
    ) : (
      cart.step.name !== 'none' && <CartPanel cart={cart} />
    );
  const filters = codes.length > 1 && !match && (
    <CodeFilters
      codes={codes}
      shownCount={list.length}
      answers={activeAnswers}
      onAnswer={setAnswers}
    />
  );
  const terms = (
    <section className="terms" aria-labelledby="terms-title">
      <h2 id="terms-title">{hasCodes ? 'Promo code terms' : `About ${name} codes`}</h2>
      <ul>
        {store.terms.map((term) => (
          <li key={term}>{term}</li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <Header />
      <main id="main" className="wrap store codes-page">
        <div className="store-grid">
          <Breadcrumb domain={domain} name={name} />
          {isWide && (
            <aside className="store-side" aria-label={`Shopping at ${name}`}>
              <div className="shop">
                <LogoTile domain={domain} />
                <Rating reviews={store.reviews} />
              </div>
              {ownCart ||
                (upload && (
                  <div className="share-cart">
                    {upload}
                    <p>Share your cart for personalized code recommendations.</p>
                  </div>
                ))}
              {filters}
              {terms}
            </aside>
          )}
          <div className="store-main">
            <p className="commission">SimplyCodes may earn a commission when you buy.</p>
            <div className="store-top">
              {!isWide && <LogoTile domain={domain} />}
              <div>
                <h1 tabIndex={-1}>{name} Promo Codes and Discounts</h1>
                <p>
                  {hasCodes ? `${offerCount} verified offers` : '0 verified codes'} as of {AS_OF}
                </p>
                {!isWide && <Rating reviews={store.reviews} />}
              </div>
            </div>
            <div className="jump-bar">
              <JumpLinks hasCodes={hasCodes} />
              {!isWide && upload}
            </div>
            {!isWide && ownCart}
            {hasCodes ? (
              <section id="codes" aria-labelledby="codes-title">
                <h2 className="sr" id="codes-title">
                  Codes
                </h2>
                {!isWide && filters}
                {first.length > 0 && <ul className="code-list">{first.map(card)}</ul>}
                {list.length === 0 && (
                  <p className="codes-empty">No {name} codes match those filters.</p>
                )}
                {more.length > 0 && (
                  <>
                    <h2 className="more-codes">More codes</h2>
                    <ul className="code-list">{more.map(card)}</ul>
                  </>
                )}
                {!isWide && terms}
                <p className="sr" role="status">
                  {list.length < codes.length && `${list.length} of ${codes.length} codes shown`}
                </p>
              </section>
            ) : (
              <>
                <section className="no-codes">
                  <h2>No working {name} codes right now</h2>
                  <p>You can still save with these.</p>
                </section>
                {!isWide && terms}
              </>
            )}
            <BestDeals name={name} deals={store.deals} />
            <Reviews reviews={store.reviews} />
          </div>
        </div>
        <p className="sr" role="status">
          {describeCopy(result)}
        </p>
        <p className="sr" role="status">
          {feedbackAnnouncement}
        </p>
      </main>
      <Footer />
    </>
  );
}
