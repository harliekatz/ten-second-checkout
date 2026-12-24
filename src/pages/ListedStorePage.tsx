/** Sephora and Crocs. The same page as Nike and VistaPrint, without the question about how a code went. */
import { CartPanel } from '@/cart/CartPanel';
import { setDraft } from '@/cart/draft';
import { useStoreCart } from '@/cart/useStoreCart';
import { Coupon } from '@/components/Coupon';
import { RedeemCode } from '@/components/RedeemCode';
import { OtherWaysToSave, StoreLayout } from '@/components/StoreLayout';
import { STORES, type Code } from '@/data/offers';
import { describeCopy, useCopyCode } from '@/hooks/useCopyCode';
import { useOpenDetails, useRestorePlace } from '@/hooks/useReturn';

export function ListedStorePage({ domain }: { domain: string }) {
  useRestorePlace();
  const store = STORES[domain]!;
  const { result, stateOf, copyAndGo } = useCopyCode();
  const cartPanel = useStoreCart(domain);
  const details = useOpenDetails();
  const redeem = (offer: Code) => (
    <RedeemCode
      code={offer.code}
      describe={offer.amount}
      store={store.name}
      cart={store.cart!}
      copyState={stateOf(offer.code)}
      onRedeem={() => copyAndGo(offer)}
    />
  );
  return (
    <StoreLayout
      domain={domain}
      store={store}
      onMatch={() => setDraft({ from: 'typed', store: domain })}
      status={describeCopy(result)}
    >
      {cartPanel.open && (
        <CartPanel
          domain={domain}
          name={store.name}
          codes={store.codes}
          onClose={cartPanel.close}
          redeem={redeem}
        />
      )}
      {/* True at any total: 20% is at least $20 from $100, and at least $15 from $75. */}
      {domain === 'crocs.com' && (
        <p className="note">
          <b>Everything full price?</b> COZY20 takes off the most.
        </p>
      )}
      <ul className="cpns" id="codes" aria-label={`${store.name} codes`}>
        {store.codes.map((offer, i) => (
          <Coupon
            key={offer.id}
            store={store.name}
            offer={offer}
            first={i === 0}
            redeem={redeem(offer)}
            open={details.open === offer.id}
            onToggle={() => details.toggle(offer.id)}
          />
        ))}
      </ul>
      <OtherWaysToSave sales={store.sales} />
    </StoreLayout>
  );
}
