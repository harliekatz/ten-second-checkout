/**
 * A shopper's cart on a store's page. A picture is read on their device, and the codes are ranked at once if that settles it. If it doesn't, the store's question opens with whatever was read filled in.
 * The numbers are kept for an hour in this tab, so they're still there after Back. The picture is only in memory, and goes when the page does.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { track } from '@/lib/events';
import { animateChange } from '@/lib/motion';
import { reviewStates } from '@/lib/reviewStates';
import { readSession, writeSession } from '@/lib/session';
import { resetCapture } from './captureTab';
import { setDraft, useDraft } from './draft';
import {
  cartTotal,
  matchCodes,
  type CartItem,
  type Match,
  type PartialCart,
  type StoreCart,
} from './matchCodes';
import { parseCart, toCartFacts } from './parseCart';
import { readPicture } from './readPicture';

/** Why a picture didn't settle it. */
export type Problem =
  | { kind: 'no-subtotal' }
  | { kind: 'has-code' }
  | { kind: 'unreadable' }
  | { kind: 'other-store'; store: string };

export type CartStep =
  | { name: 'none' }
  | { name: 'reading'; progress: number }
  | { name: 'problem'; problem: Problem }
  /** `checking`: a picture showed some of it, and they're asked for the rest. */
  | { name: 'asking'; checking?: boolean }
  /** `restored`: from an earlier visit in this tab, so it doesn't take the keyboard. */
  | { name: 'matched'; cart: StoreCart; match: Match; restored?: boolean };

const HOUR = 3_600_000;
interface SavedCart {
  at: number;
  cart: StoreCart;
}
const keyFor = (domain: string) => `cart:${domain}`;
const loadCart = (domain: string) => {
  const saved = readSession<SavedCart>(keyFor(domain));
  return saved && Date.now() - saved.at < HOUR ? saved.cart : null;
};
const saveCart = (domain: string, cart: StoreCart | null) =>
  writeSession(keyFor(domain), cart && ({ at: Date.now(), cart } satisfies SavedCart));

const matched = (cart: StoreCart) => ({
  name: 'matched' as const,
  cart,
  match: matchCodes(cart),
});
const NO_CART: CartStep = { name: 'none' };

export const SAMPLE_CARTS = ['both', 'mug'] as const;
/** The picture goes through the same reader as anyone's own. */
async function openSampleCart(sample: (typeof SAMPLE_CARTS)[number], store: string) {
  const picture = await fetch(`/cart/sample-${sample}.webp`).then((r) => r.blob());
  setDraft({
    picture: new File([picture], `sample-${sample}.webp`, { type: 'image/webp' }),
    store,
  });
}

export function useCart(domain: string) {
  const [step, setStep] = useState<CartStep>(() => {
    const saved = loadCart(domain);
    return saved ? { ...matched(saved), restored: true } : NO_CART;
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [picture, setPicture] = useState<File>();
  /** What's known so far, to fill in the questions. */
  const [known, setKnown] = useState<PartialCart>(() => loadCart(domain) ?? {});
  /** A newer picture, or closing the panel, makes an older reading irrelevant. */
  const latest = useRef(0);
  const itemsRead = useRef<CartItem[]>(undefined);

  const submit = useCallback(
    (cart: StoreCart) => {
      const items = itemsRead.current;
      // The products go with it only while they still come to the same amount.
      const stillAddsUp = items?.reduce((sum, item) => sum + item.price, 0) === cartTotal(cart);
      const next: StoreCart = stillAddsUp ? { ...cart, items } : cart;
      saveCart(domain, next);
      track('cart_compared', undefined, domain);
      animateChange(() => {
        setKnown(next);
        setStep(matched(next));
      });
    },
    [domain],
  );

  const read = useCallback(
    async (file: File) => {
      const mine = ++latest.current;
      const isCurrent = () => mine === latest.current;
      saveCart(domain, null);
      itemsRead.current = undefined;
      setKnown({});
      setMenuOpen(false);
      setPicture(file);
      setStep({ name: 'reading', progress: 0 });
      try {
        const words = await readPicture(file, (progress) => {
          if (isCurrent()) setStep({ name: 'reading', progress });
        });
        if (!isCurrent()) return;
        const parsed = parseCart(words, domain);
        const { cart, partial } = toCartFacts(parsed, domain);
        itemsRead.current = parsed.items;
        const stop = (problem: Problem) => setStep({ name: 'problem', problem });
        if (parsed.otherStore) {
          setKnown(partial);
          stop({ kind: 'other-store', store: parsed.otherStore });
        } else if (parsed.hasCode) stop({ kind: 'has-code' });
        else if (cart) submit(cart);
        else if (parsed.subtotal === undefined) stop({ kind: 'no-subtotal' });
        else {
          setKnown(partial);
          setStep({ name: 'asking', checking: true });
        }
      } catch {
        if (isCurrent()) setStep({ name: 'problem', problem: { kind: 'unreadable' } });
      }
    },
    [domain, submit],
  );

  const enterByHand = useCallback(() => {
    latest.current++;
    resetCapture();
    setMenuOpen(false);
    setStep({ name: 'asking' });
  }, []);

  const trySample = useCallback(
    (sample: (typeof SAMPLE_CARTS)[number]) =>
      openSampleCart(sample, domain).catch(() =>
        setStep({ name: 'problem', problem: { kind: 'unreadable' } }),
      ),
    [domain],
  );

  const { draft } = useDraft();
  const arrived = draft?.store === domain ? draft : null;
  // Before the first paint, so "Enter it manually" on the homepage lands on the question.
  useLayoutEffect(() => {
    if (!arrived) return;
    setDraft(null);
    if (arrived.picture) void read(arrived.picture);
    else enterByHand();
  }, [arrived, read, enterByHand]);

  useEffect(() => {
    const sample = reviewStates.sampleCart();
    if (sample && domain === 'vistaprint.com') void trySample(sample);
  }, [domain, trySample]);

  useEffect(
    () => () => {
      latest.current++;
      resetCapture();
    },
    [],
  );

  return {
    domain,
    step,
    picture,
    known,
    menuOpen,
    openMenu: () => {
      resetCapture();
      setMenuOpen(true);
    },
    closeMenu: () => setMenuOpen(false),
    enterByHand,
    trySample,
    submit,
    clear: () => {
      latest.current++;
      resetCapture();
      saveCart(domain, null);
      setDraft(null);
      animateChange(() => {
        setKnown({});
        setPicture(undefined);
        setStep(NO_CART);
      });
      setTimeout(() => document.querySelector<HTMLElement>('.upload-button')?.focus());
    },
  };
}
export type Cart = ReturnType<typeof useCart>;
