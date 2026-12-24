/**
 * Nike and VistaPrint. Their codes have a full record here, so the page can also ask how one went and say what to do next.
 * It never guesses which code fits someone. A cart comparison does that, and only when they ask.
 */
import { CartPanel } from '@/cart/CartPanel';
import { setDraft } from '@/cart/draft';
import { useStoreCart } from '@/cart/useStoreCart';
import { Coupon } from '@/components/Coupon';
import { MoreCodes } from '@/components/MoreCodes';
import { OutcomePrompt } from '@/components/OutcomePrompt';
import { RedeemCode } from '@/components/RedeemCode';
import { OtherWaysToSave, StoreLayout } from '@/components/StoreLayout';
import { STORES, type Code, type MinorCode } from '@/data/offers';
import { describeCopy } from '@/hooks/useCopyCode';
import { useOpenDetails, useRestorePlace } from '@/hooks/useReturn';
import { useStoreVisit } from '@/hooks/useStoreVisit';

export const hasFullRecord = (domain: string) =>
  domain === 'nike.com' || domain === 'vistaprint.com';

export function StorePage({ domain }: { domain: string }) {
  useRestorePlace();
  const store = STORES[domain]!;
  const visit = useStoreVisit(domain);
  const cartPanel = useStoreCart(domain);
  const details = useOpenDetails();
  const canCompare = domain === 'vistaprint.com';
  const { held } = visit;

  const redeem = (offer: Code | MinorCode, describe = offer.amount) => (
    <RedeemCode
      code={offer.code}
      describe={describe}
      store={store.name}
      cart={store.cart!}
      copyState={visit.copyStateOf(offer.id)}
      onRedeem={() => visit.copyAndGo(offer)}
      onOpenCart={visit.openCart}
    />
  );
  const redeemBest = (code: string, describe: string) =>
    redeem(
      store.codes.find((c) => c.code === code)!,
      describe,
    );
  const compare = () => setDraft({ from: 'typed', store: domain });
  const outcome = <OutcomePrompt visit={visit} onCompare={compare} />;

  return (
    <StoreLayout
      domain={domain}
      store={store}
      status={
        held && visit.copy !== 'idle' ? describeCopy({ code: held.code, state: visit.copy }) : ''
      }
    >
      {cartPanel.open && (
        <CartPanel
          domain={domain}
          name={store.name}
          codes={store.codes}
          onClose={cartPanel.close}
          redeem={redeem}
          redeemBest={canCompare ? redeemBest : undefined}
        />
      )}
      {canCompare && !cartPanel.open && (
        <p className="note">
          <b>Already on sale?</b> A code replaces the sale price, so your total can go up.{' '}
          <button type="button" className="t match" onClick={compare}>
            Compare my cart
          </button>
        </p>
      )}
      <ul className="cpns" id="codes" aria-label={`${store.name} codes`}>
        {store.codes.map((offer, i) => (
          <Coupon
            key={offer.id}
            store={store.name}
            offer={offer}
            first={i === 0}
            refused={canCompare && visit.isRefused(offer.id)}
            redeem={redeem(offer)}
            open={details.open === offer.id}
            onToggle={() => details.toggle(offer.id)}
            after={held?.id === offer.id && outcome}
          />
        ))}
      </ul>
      {store.moreCodes.length > 0 && (
        <MoreCodes codes={store.moreCodes} heldId={held?.id} redeem={redeem} after={outcome} />
      )}
      <OtherWaysToSave sales={store.sales} />
    </StoreLayout>
  );
}
