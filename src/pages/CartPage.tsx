/** Where a picture from the homepage lands. The store's name is usually in it, so it's read and carried on to that store's page. If it isn't, this asks which store it's from. */
import { useEffect, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { NOT_A_PICTURE, openFilePicker, setDraft, useDraft } from '@/cart/draft';
import { OwnPicture } from '@/cart/OwnPicture';
import { findStore } from '@/cart/parseCart';
import { readPicture } from '@/cart/readPicture';
import { Footer, Header } from '@/components/Layout';
import { StoreLogo } from '@/components/StoreLogo';
import { MAIN_STORES } from '@/data/stores';
import { navigate, routes } from '@/lib/router';

const continueAt = (picture: File, store: string) => {
  setDraft({ picture, store });
  navigate(routes.store(store));
};

export function CartPage() {
  const { draft, notAPicture } = useDraft();
  const picture = draft?.picture;
  /** A picture without a store's name in it. */
  const [unknown, setUnknown] = useState<File | null>(null);
  const isReading = !!picture && unknown !== picture;
  useEffect(() => {
    document.title = 'Your cart | SimplyCodes';
  }, []);
  useEffect(() => {
    if (!picture) return;
    let isCurrent = true;
    readPicture(picture)
      .then(findStore)
      .catch(() => undefined)
      .then((store) => {
        if (!isCurrent) return;
        if (store) continueAt(picture, store);
        else setUnknown(picture);
      });
    return () => {
      isCurrent = false;
    };
  }, [picture]);
  const title = isReading
    ? 'Finding your store'
    : picture
      ? 'Which store is this from?'
      : 'Find codes for your cart';
  return (
    <>
      <Header />
      <main id="main" className="wrap cartpage" aria-busy={isReading || undefined}>
        <h1 tabIndex={-1} aria-live="polite">
          {title}
        </h1>
        {picture ? (
          <div className="check">
            <OwnPicture file={picture} />
            {!isReading && (
              <div>
                <ul className="tiles which">
                  {MAIN_STORES.map(({ domain, name }) => (
                    <li key={domain}>
                      <button type="button" onClick={() => continueAt(picture, domain)}>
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
            )}
          </div>
        ) : (
          <div className="up">
            <button type="button" className="btn line" onClick={() => openFilePicker()}>
              <UploadSimple size={19} weight="bold" aria-hidden="true" />
              <span>Upload screenshot for personalized codes</span>
            </button>
            {notAPicture && (
              <p className="err" role="alert">
                {NOT_A_PICTURE}
              </p>
            )}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
