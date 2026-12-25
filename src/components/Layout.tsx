/** The top and bottom of every page. */
import type { ReactNode } from 'react';
import { isDesktop } from '@/lib/device';
import { Link, routes } from '@/lib/router';
import { CategoryMenu } from './CategoryMenu';
import { StoreSearch } from './StoreSearch';
import { Wordmark } from './Wordmark';

/** SimplyCodes' own page in the Chrome Web Store. */
const WEB_STORE =
  'https://chromewebstore.google.com/detail/simplycodes-verified-coup/gfkpklgmocbcbdabfellcnikamdaeajd';

export const AddToChrome = ({
  otherwise = null,
}: {
  /** What a phone gets, since only computers can add it. */
  otherwise?: ReactNode;
}) =>
  isDesktop() ? (
    <div className="chrome">
      <a className="btn line" href={WEB_STORE} target="_blank" rel="noopener">
        <img src="/chrome.svg" alt="" width={20} height={20} />
        <span>Add to Chrome</span>
        <span className="sr"> (opens the Chrome Web Store)</span>
      </a>
    </div>
  ) : (
    otherwise
  );

export const Header = ({
  hideSearch,
}: {
  /** The page has its own way to find a store. */
  hideSearch?: boolean;
}) => (
  <header className="bar" data-bare={hideSearch || undefined}>
    <a className="skip" href="#main">
      Skip to content
    </a>
    <div className="wrap">
      <Link to={routes.home} className="mark" aria-label="SimplyCodes home">
        <Wordmark height={36} />
      </Link>
      {!hideSearch && <StoreSearch small />}
      <nav aria-label="Main">
        <Link to={routes.stores()}>Stores</Link>
        <CategoryMenu />
        <Link to={routes.about}>About</Link>
      </nav>
      <div className="tools">
        <AddToChrome />
      </div>
    </div>
  </header>
);

export const Footer = () => (
  <footer className="foot">
    <div className="wrap">
      <Wordmark height={28} />
      <nav aria-label="More">
        <Link to={routes.stores()}>Stores</Link>
        <Link to={routes.about}>About</Link>
      </nav>
      <p>SimplyCodes may earn a commission when you buy through its links.</p>
    </div>
  </footer>
);
