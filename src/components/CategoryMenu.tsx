/** Categories in the header. The word goes to the page of every store, which has the categories down its side. A mouse over it opens the list, and the arrow does the same for a finger or the keyboard. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { CATEGORIES } from '@/data/categories';
import { Link, navigate, routes } from '@/lib/router';

/** So the list doesn't open under a mouse on its way past, or close on the way to it. */
const OPEN_DELAY = 110;
const CLOSE_DELAY = 220;

export function CategoryMenu() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLButtonElement>(null);
  /** How the press on the arrow began. */
  const pressedWith = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const setNow = (next: boolean) => {
    clearTimeout(timer.current);
    setOpen(next);
  };
  const setSoon = (next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  };
  const openOnHover = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') setSoon(true, OPEN_DELAY);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setNow(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setNow(false);
      if (box.current?.contains(document.activeElement)) arrow.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  return (
    <div
      className="cats"
      ref={box}
      onPointerEnter={() => clearTimeout(timer.current)}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setSoon(false, CLOSE_DELAY);
      }}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setNow(false);
      }}
    >
      <Link to={routes.stores()} onPointerEnter={openOnHover} onClick={() => setNow(false)}>
        Categories
      </Link>
      <button
        type="button"
        ref={arrow}
        aria-label="List categories"
        aria-expanded={open}
        aria-controls={id}
        onPointerEnter={openOnHover}
        onPointerDown={(e) => {
          pressedWith.current = e.pointerType;
        }}
        onClick={(e) => {
          // A mouse has already opened the list by the time it's here, so its press goes where the word does. Safari can report the click after a tap as a mouse's, so this goes by how the press began. A keyboard's click has no detail.
          const withMouse = e.detail > 0 && pressedWith.current === 'mouse';
          setNow(!withMouse && !open);
          if (withMouse) navigate(routes.stores());
        }}
      >
        <CaretDown size={12} weight="bold" aria-hidden="true" />
      </button>
      <div className="cats-menu" id={id} hidden={!open}>
        <ul>
          {CATEGORIES.map(([category, name, Icon]) => (
            <li key={category}>
              <Link to={routes.stores(category)} onClick={() => setNow(false)}>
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
