/** The layout of a store page: offers on the right, and on the left the store and what the marks on its codes mean. On a phone the column goes under the offers, so the first code is still the first thing. */
import type { ReactNode } from 'react';
import { PROOF_LABEL, STORES, type ProofSource } from '@/data/offers';
import { VerifyLink } from './Layout';
import { ProofMark } from './OfferParts';
import { StoreLogo } from './StoreLogo';

const MARKS: [ProofSource, string][] = [
  ['test', 'We applied the code in the store’s cart and the total dropped.'],
  ['user', 'A community member checked the code and marked it as working.'],
  ['shopper', 'A shopper said it worked on their own order.'],
];

export function StoreColumns({
  name,
  domain,
  hideCodes,
  heading,
  children,
}: {
  name: string;
  domain: string;
  hideCodes?: boolean;
  heading: ReactNode;
  children: ReactNode;
}) {
  const offers = hideCodes ? undefined : STORES[domain];
  const { codes = [], moreCodes = [], sales = [] } = offers ?? {};
  const sections = [
    { id: 'codes', title: moreCodes.length ? 'Top codes' : 'Codes', count: codes.length },
    { id: 'sales', title: 'No code needed', count: sales.length },
    { id: 'more', title: 'More codes', count: moreCodes.length },
  ].filter((s) => s.count > 0);
  // Only the marks beside a code on this page.
  const marks = MARKS.filter(([by]) => codes.some((c) => c.proof?.by === by));
  return (
    <div className="beside">
      <div className="beside-main">
        {heading}
        {sections.length > 1 && (
          <nav className="tabs" aria-label="On this page">
            <ul>
              {sections.map(({ id, title, count }, i) => (
                <li key={id}>
                  <a href={`#${id}`} data-on={i === 0 || undefined}>
                    {title} <span>{count}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {children}
      </div>
      <aside className="rail" aria-label={`About these ${name} offers`}>
        <div className="rail-logo" aria-hidden="true">
          {domain === 'nike.com' ? (
            <img className="logo" src="/logos/nike-wide.webp" alt="" width={146} height={80} />
          ) : (
            <StoreLogo name={name} domain={domain} />
          )}
        </div>
        <p className="rail-name">{name}</p>
        {marks.length > 0 && (
          <section aria-labelledby="marks">
            <h2 id="marks">What the marks mean</h2>
            <dl>
              {marks.map(([by, meaning]) => (
                <div key={by} data-by={by}>
                  <dt>
                    <ProofMark by={by} />
                    {PROOF_LABEL[by]}
                  </dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
            <VerifyLink />
          </section>
        )}
        <p className="paid">When you buy through our links, we may earn a commission.</p>
      </aside>
    </div>
  );
}
