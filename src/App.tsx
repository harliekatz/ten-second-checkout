import { useEffect, useRef } from 'react';
import { useDraft } from '@/cart/draft';
import { Footer, Header } from '@/components/Layout';
import { hasCodes } from '@/data/offers';
import { focusHeading } from '@/lib/focus';
import { navigate, routes, usePath } from '@/lib/router';
import { CartPage } from '@/pages/CartPage';
import { HomePage } from '@/pages/HomePage';
import { ListedStorePage } from '@/pages/ListedStorePage';
import { NoCodesPage } from '@/pages/NoCodesPage';
import { StorePage, hasFullRecord } from '@/pages/StorePage';
import { StoresPage } from '@/pages/StoresPage';
import { UnlistedStorePage } from '@/pages/UnlistedStorePage';

const STORE = '/store/';

export function App() {
  const path = usePath();
  useFocusOnNavigation(path);
  // A screenshot added where the store isn't known yet: the next page asks whose it is.
  const { draft } = useDraft();
  // Once for each picture, so they can still go Back or anywhere else.
  useEffect(() => {
    if (draft?.from === 'own' && !draft.store) navigate(routes.cart);
  }, [draft]);

  if (path === routes.home) return <HomePage />;
  if (path === routes.stores()) return <StoresPage />;
  if (path === routes.cart) return <CartPage />;
  const domain = path.startsWith(STORE) && domainFrom(path.slice(STORE.length));
  if (!domain) return <NotFoundPage />;
  if (domain === 'apple.com') return <NoCodesPage />;
  if (hasFullRecord(domain)) return <StorePage key={domain} domain={domain} />;
  if (hasCodes(domain)) return <ListedStorePage key={domain} domain={domain} />;
  return <UnlistedStorePage key={domain} domain={domain} />;
}

function domainFrom(segment: string) {
  try {
    return decodeURIComponent(segment)
      .replace(/^www\./, '')
      .toLowerCase();
  } catch {
    return null;
  }
}

/** A new page starts at its heading, for the keyboard and for a screen reader too. The first page is left to the browser. */
function useFocusOnNavigation(path: string) {
  const previous = useRef<string | null>(null);
  useEffect(() => {
    const from = previous.current;
    previous.current = path;
    if (from === path) return;
    const section = location.hash.slice(1);
    if (section) document.getElementById(section)?.scrollIntoView();
    if (from !== null) focusHeading(section || 'main');
  }, [path]);
}

function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found | SimplyCodes';
  }, []);
  return (
    <>
      <Header />
      <main id="main" className="wrap plain">
        <h1>We can’t find that page.</h1>
        <p className="lead">Search for a store above to keep going.</p>
      </main>
      <Footer />
    </>
  );
}
