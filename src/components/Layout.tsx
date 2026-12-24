/** The top and bottom of every page. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES } from '@/data/categories';
import { READ_ON } from '@/data/offers';
import { isDesktop } from '@/lib/device';
import { focusHeading, glideTo } from '@/lib/focus';
import { motionAllowed } from '@/lib/motion';
import { Link, isModified, navigate, routes, usePath, useQuery } from '@/lib/router';
import { StoreSearch } from './StoreSearch';
import { Wordmark } from './Wordmark';

/** A panel that opens with a press, so it works the same with a mouse, a finger and a keyboard. A press outside it or Escape closes it. */
function useDisclosure() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  return { open, setOpen, box, button };
}

function CategoryMenu() {
  const id = useId();
  const { open, setOpen, box, button } = useDisclosure();
  const current = useQuery('kind');
  const onStores = usePath() === '/stores';
  return (
    <div
      className="cats"
      ref={box}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={button}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        Categories
        <CaretDown size={14} weight="bold" aria-hidden="true" />
      </button>
      <div className="cats-menu" id={id} hidden={!open}>
        <ul>
          {CATEGORIES.map(([category, name, Icon]) => (
            <li key={category}>
              <Link
                to={routes.stores(category)}
                aria-current={onStores && current === category ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                <Icon size={20} aria-hidden="true" />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Long enough for the homepage to be drawn before travelling down it. */
const PAGE_CHANGE_MS = 350;

/** Travels down the homepage to the section, so it's clear where it is. */
function goToVerify(fromHome: boolean) {
  if (!fromHome) navigate(routes.home);
  setTimeout(
    () => {
      const section = document.getElementById('verify');
      if (!section) return;
      if (motionAllowed()) glideTo(section);
      else section.scrollIntoView();
      focusHeading('verify');
    },
    fromHome ? 0 : PAGE_CHANGE_MS,
  );
}

export function VerifyLink() {
  const onHome = usePath() === '/';
  return (
    <a
      href={routes.verify}
      onClick={(e) => {
        if (isModified(e)) return;
        e.preventDefault();
        goToVerify(onHome);
      }}
    >
      How we verify
    </a>
  );
}

const StoresLink = () => <Link to={routes.stores()}>Stores</Link>;

/** Nothing installs from here. Pressing it says so, in place. */
function AddToChrome() {
  const id = useId();
  const { open, setOpen, box, button } = useDisclosure();
  if (!isDesktop()) return null;
  return (
    <div className="chrome" ref={box}>
      <button
        type="button"
        ref={button}
        className="btn line"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <img src="/chrome.svg" alt="" width={20} height={20} />
        <span>Add to Chrome</span>
      </button>
      <p id={id} role="status" hidden={!open}>
        {open && 'The extension isn’t part of this prototype.'}
      </p>
    </div>
  );
}

/** The same button again, beside how codes are verified. */
export const ExtensionPromo = () =>
  isDesktop() ? (
    <section className="addon" aria-labelledby="addon">
      <div>
        <h3 id="addon">Add our extension</h3>
        <p>See these codes at the store’s checkout.</p>
      </div>
      <AddToChrome />
    </section>
  ) : null;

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
        <StoresLink />
        <CategoryMenu />
        <VerifyLink />
      </nav>
      <div className="tools">
        <AddToChrome />
      </div>
    </div>
  </header>
);

export const Footer = ({
  hideDate,
}: {
  /** Not every code on the page is from that day. */
  hideDate?: boolean;
}) => (
  <footer className="foot">
    <div className="wrap">
      <Wordmark height={28} />
      <nav aria-label="More">
        <StoresLink />
        <VerifyLink />
      </nav>
      <p>SimplyCodes may earn a commission when you buy through its links.</p>
      <p>
        Store names and logos belong to their owners. Design prototype
        {!hideDate && `, codes from ${READ_ON}`}. Usage counts, results, times and some offer
        details are examples.
      </p>
    </div>
  </footer>
);
