/** Every store's own logo, drawn at a size that gives them all about the same weight. A store without a file gets a plain treatment that doesn't pretend to be a logo. */
import { AppleLogo } from '@phosphor-icons/react/dist/csr/AppleLogo';
import { Storefront } from '@phosphor-icons/react/dist/csr/Storefront';
import sizes from '@/data/logoSizes.json';

const SIZES = sizes as unknown as Record<string, [width: number, height: number] | undefined>;

export function StoreLogo({
  name,
  domain,
  scale = 1,
  eager,
  onWhite,
}: {
  name: string;
  domain: string;
  scale?: number;
  /** Fetched with the page, so it isn't still arriving when someone scrolls to it. */
  eager?: boolean;
  /** The version made for a white background. */
  onWhite?: boolean;
}) {
  const size = SIZES[domain];
  if (domain === 'apple.com')
    return <AppleLogo className="logo" size={44 * scale} weight="fill" aria-label={name} />;
  if (!size)
    return (
      <span className="logo-none">
        <Storefront size={22 * scale} aria-hidden="true" />
        <b>{name}</b>
      </span>
    );
  return (
    <img
      className="logo"
      src={`/logos/${onWhite ? 'light/' : ''}${domain}.webp`}
      alt={name}
      width={Math.round(size[0] * scale)}
      height={Math.round(size[1] * scale)}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'low' : undefined}
      decoding="async"
    />
  );
}
