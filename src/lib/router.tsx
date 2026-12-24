/** Four routes don't need a library. */
import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';

export const routes = {
  home: '/',
  cart: '/cart',
  verify: '/#verify',
  stores: (category?: string) =>
    `/stores${category ? `?kind=${encodeURIComponent(category)}` : ''}`,
  store: (domain: string) => `/store/${domain}`,
};

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    removeEventListener('popstate', listener);
  };
};

/** The path without a slash at the end. */
const currentPath = () => location.pathname.replace(/\/+$/, '') || '/';
export const usePath = () => useSyncExternalStore(subscribe, currentPath);
export const useQuery = (key: string) =>
  useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get(key));

export function navigate(to: string) {
  const url = new URL(to, location.href);
  if (url.pathname === location.pathname && url.search === location.search) return;
  history.pushState(null, '', url);
  listeners.forEach((listener) => listener());
  if (!url.hash) scrollTo(0, 0);
}

/** A press that should open a new tab or window belongs to the browser. */
export const isModified = (e: MouseEvent) =>
  e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;

export function Link({
  to,
  onClick,
  ...rest
}: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={to}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || isModified(e)) return;
        e.preventDefault();
        navigate(to);
      }}
    />
  );
}
