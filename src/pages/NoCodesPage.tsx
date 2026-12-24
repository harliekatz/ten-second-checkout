/** A well-known store that rarely offers codes. The page says so, and shows the other ways to pay less. */
import { useEffect } from 'react';
import { CartPanel } from '@/cart/CartPanel';
import { useStoreCart } from '@/cart/useStoreCart';
import { SaleRows } from '@/components/Coupon';
import { Footer, Header } from '@/components/Layout';
import { StoreColumns } from '@/components/StoreColumns';
import { CodesElsewhere, NoCodes, StoreHeading } from '@/components/StorePageParts';
import { STORES } from '@/data/offers';
import { track } from '@/lib/events';

const DOMAIN = 'apple.com';

export function NoCodesPage() {
  const { name, sales } = STORES[DOMAIN]!;
  const cartPanel = useStoreCart(DOMAIN);
  useEffect(() => {
    document.title = `${name} promo codes | SimplyCodes`;
    track('view', undefined, DOMAIN);
  }, [name]);
  return (
    <>
      <Header />
      <main id="main" className="wrap store" data-side="">
        <StoreColumns
          name={name}
          domain={DOMAIN}
          heading={<StoreHeading name={name} domain={DOMAIN} />}
        >
          {cartPanel.open && (
            <CartPanel
              domain={DOMAIN}
              name={name}
              codes={[]}
              onClose={cartPanel.close}
              redeem={() => null}
            />
          )}
          <NoCodes
            body={`${name} rarely offers public promo codes, so it’s fine to check out without one.`}
            asOf="Dec 23"
          />
          <SaleRows store={name} sales={sales} />
        </StoreColumns>
        <CodesElsewhere domain={DOMAIN} />
      </main>
      <Footer />
    </>
  );
}
