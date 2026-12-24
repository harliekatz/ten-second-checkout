/** Apple rarely offers codes. The page says so first, says how that's known, and puts what does save money right under it. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { useId } from 'react';
import { useStoreCart } from '@/cart/useStoreCart';
import { Results, TrustLine } from '@/components/Results';
import { OtherWaysToSave, StoreLayout } from '@/components/StoreLayout';
import { STORES } from '@/data/offers';
import { useOpenDetails, useRestorePlace } from '@/hooks/useReturn';

const DOMAIN = 'apple.com';

export function NoCodesPage() {
  useRestorePlace();
  // There's nothing to match a cart with here, so one added for another store is put away.
  useStoreCart(DOMAIN);
  const store = STORES[DOMAIN]!;
  const details = useOpenDetails();
  const triedId = useId();
  const open = details.open === DOMAIN;
  return (
    <StoreLayout domain={DOMAIN} store={store}>
      <div className="cpn none">
        <h2>No {store.name} codes right now</h2>
        <p>{store.name} rarely offers them. You can check out without one.</p>
        <div className="none-by">
          <TrustLine level="none" text="Last checked 2 hours ago" />
          <button
            type="button"
            className="det"
            aria-expanded={open}
            aria-controls={triedId}
            onClick={() => details.toggle(DOMAIN)}
          >
            What we tried
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {open && (
          <div id={triedId}>
            <Results list={store.tried!} />
          </div>
        )}
      </div>
      <OtherWaysToSave title={`Ways to save at ${store.name}`} sales={store.sales} large />
      <p className="paid">We may earn a commission.</p>
    </StoreLayout>
  );
}
