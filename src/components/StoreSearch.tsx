/** Which store? A name, a pasted link or "nike promo code" all work. */
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { navigate, routes } from '@/lib/router';
import { track } from '@/lib/events';
import {
  TOP_STORES,
  countAt,
  countCodes,
  domainIn,
  findStores,
  loadStores,
  loadedStores,
  type StoreEntry,
} from '@/data/stores';
import { StoreLogo } from './StoreLogo';

/** What the empty box offers. */
const SUGGESTED = TOP_STORES.filter((s) => s.domain !== 'temu.com').slice(0, 5);

export function StoreSearch({ small }: { small?: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  /** Whether the whole list has been asked for. Until then, no match only means "not yet". */
  const [loaded, setLoaded] = useState(false);
  const typed = query.trim().length > 0;
  const [stores, setStores] = useState(loadedStores);
  const hits = useMemo(
    () => (typed ? findStores(query, 5, stores) : SUGGESTED),
    [query, typed, stores],
  );
  const loadAll = async () => {
    const all = await loadStores();
    setStores(all);
    setLoaded(true);
    return all;
  };
  const load = () => {
    if (!loaded) void loadAll();
  };
  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, id]);
  const pick = (s: StoreEntry) => {
    setOpen(false);
    setQuery('');
    setActive(-1);
    input.current?.blur();
    track('store_searched', undefined, s.domain);
    navigate(routes.store(s.domain));
  };
  const submit = async () => {
    if (active >= 0) return pick(hits[active]);
    if (!typed) {
      input.current?.focus();
      setOpen(true);
      return;
    }
    const [first] = findStores(query, 1, await loadAll());
    if (first) pick(first);
    else {
      setOpen(true);
      input.current?.focus();
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) =>
        e.key === 'ArrowDown' ? (i + 1) % hits.length : (i <= 0 ? hits.length : i) - 1,
      );
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        setActive(-1);
      } else if (query) setQuery('');
    }
  };
  const link = domainIn(query);
  return (
    <form
      className="find"
      role="search"
      data-small={small || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false);
          setActive(-1);
        }
      }}
    >
      <label className="sr" htmlFor={id}>
        Find codes for a store
      </label>
      <div className="slot">
        <MagnifyingGlass size={small ? 19 : 24} weight="bold" aria-hidden="true" />
        <input
          ref={input}
          id={id}
          value={query}
          placeholder="Search stores"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && open ? `${id}-${active}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            setOpen(true);
            load();
          }}
          onFocus={() => {
            setOpen(true);
            load();
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <button type="submit" className={small ? 'ic' : 'btn'} aria-label="Find codes">
          {small ? (
            <ArrowRight size={18} weight="bold" aria-hidden="true" />
          ) : (
            <span>Find codes</span>
          )}
        </button>
      </div>
      {open && (
        <div className="hits">
          {hits.length > 0 ? (
            <ul
              id={`${id}-list`}
              role="listbox"
              aria-label={typed ? 'Matching stores' : 'Popular stores'}
            >
              {hits.map((s, i) => (
                <li
                  key={s.domain}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(s)}
                  onPointerMove={() => active !== i && setActive(i)}
                >
                  <span className="hit-logo" aria-hidden="true">
                    <StoreLogo name={s.name} domain={s.domain} scale={0.46} />
                  </span>
                  <b>{s.name}</b>
                  <span>{s.count ? countCodes(countAt(s)) : 'No codes right now'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {!loaded ? (
                'Looking…'
              ) : link ? (
                <>We don’t have {link} in this list.</>
              ) : (
                <>
                  No store matches “{query.trim()}”. Check the spelling, or paste a link from the
                  store.
                </>
              )}
            </p>
          )}
        </div>
      )}
      <p className="sr" role="status">
        {open && typed && loaded
          ? hits.length
            ? `${hits.length} ${hits.length === 1 ? 'store' : 'stores'} found. First: ${hits[0].name}.`
            : 'No matching store.'
          : ''}
      </p>
    </form>
  );
}
