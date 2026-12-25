/** Every store in the list, by category. The address carries the category, so the header's menu, the homepage and a shared link all lead to the same place. */
import { useEffect, useMemo, useState } from 'react';
import { Footer, Header } from '@/components/Layout';
import { StoreTile } from '@/components/StoreTile';
import { CATEGORIES, categoryName } from '@/data/categories';
import { knownStoresFirst, loadStores, knownStores } from '@/data/stores';
import { Link, navigate, routes, useQuery } from '@/lib/router';

const PAGE_SIZE = 48;
/** Kept with the address, so Back finds the list as long as it was. */
const rememberedCount = (): number => history.state?.shown ?? PAGE_SIZE;

export function StoresPage() {
  const requested = useQuery('kind') ?? '';
  const category = CATEGORIES.some(([id]) => id === requested) ? requested : '';
  const [all, setAll] = useState(knownStores);
  const [shown, setShown] = useState(rememberedCount);
  useEffect(() => {
    void loadStores().then(setAll);
  }, []);
  useEffect(() => {
    setShown(rememberedCount());
    document.title = `${category ? categoryName(category) : 'All'} stores | SimplyCodes`;
  }, [category]);
  const stores = useMemo(
    () =>
      knownStoresFirst(all.filter((s) => s.count > 0 && (!category || s.category === category))),
    [all, category],
  );
  const showMore = () => {
    const firstNew = shown;
    setShown(shown + PAGE_SIZE);
    history.replaceState({ shown: shown + PAGE_SIZE }, '');
    setTimeout(() =>
      document
        .querySelectorAll<HTMLElement>('.tiles li > a')
        [firstNew]?.focus({ preventScroll: true }),
    );
  };
  return (
    <>
      <Header />
      <main id="main" className="wrap browse">
        <div className="aside">
          <nav className="side" aria-label="Categories">
            <ul>
              <li>
                <Link to={routes.stores()} aria-current={!category ? 'page' : undefined}>
                  All stores
                </Link>
              </li>
              {CATEGORIES.map(([id, name, Icon]) => (
                <li key={id}>
                  <Link to={routes.stores(id)} aria-current={category === id ? 'page' : undefined}>
                    <Icon size={18} aria-hidden="true" />
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h1 tabIndex={-1} aria-live="polite">
              {category ? `${categoryName(category)} stores` : 'Stores with verified codes'}
            </h1>
            <label className="chips-sel">
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => navigate(routes.stores(e.target.value || undefined))}
              >
                <option value="">All stores</option>
                {CATEGORIES.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <ul className="tiles four">
              {stores.slice(0, shown).map((store) => (
                <li key={store.domain}>
                  <StoreTile store={store} />
                </li>
              ))}
            </ul>
            <p className="end">
              {shown < stores.length && (
                <button type="button" className="btn line" onClick={showMore}>
                  Show more
                </button>
              )}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
