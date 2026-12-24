/** Where a screenshot from the homepage lands. It asks one thing, whose cart it is, and the store's own page does the rest. */
import { useEffect } from 'react';
import { setDraft, useDraft } from '@/cart/draft';
import { OwnScreenshot } from '@/cart/OwnScreenshot';
import { Footer, Header } from '@/components/Layout';
import { ScreenshotUpload } from '@/components/ScreenshotUpload';
import { StoreLogo } from '@/components/StoreLogo';
import { storesWithCodes } from '@/data/stores';
import { navigate, routes } from '@/lib/router';

export function CartPage() {
  const { draft } = useDraft();
  const picture = draft?.picture;
  useEffect(() => {
    document.title = 'Your cart | SimplyCodes';
  }, []);
  const choose = (domain: string) => {
    setDraft({ ...draft!, store: domain });
    navigate(routes.store(domain));
  };
  return (
    <>
      <Header />
      <main id="main" className="wrap cartpage">
        <h1 tabIndex={-1}>{picture ? 'Which store is this from?' : 'Find codes for your cart'}</h1>
        {picture ? (
          <div className="check">
            <OwnScreenshot file={picture} />
            <div>
              <ul className="tiles which">
                {storesWithCodes.map(({ domain, name }) => (
                  <li key={domain}>
                    <button type="button" onClick={() => choose(domain)}>
                      <StoreLogo name={name} domain={domain} />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="t"
                onClick={() => {
                  setDraft(null);
                  navigate(routes.stores());
                }}
              >
                Another store
              </button>
            </div>
          </div>
        ) : (
          <ScreenshotUpload />
        )}
      </main>
      <Footer />
    </>
  );
}
