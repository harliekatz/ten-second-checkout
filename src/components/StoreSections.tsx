/** What's around the codes on a store's page. */
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { Star } from '@phosphor-icons/react/dist/csr/Star';
import { useId, useState, type MouseEvent } from 'react';
import { categoryName } from '@/data/categories';
import type { Deal, Review } from '@/data/offers';
import { knownStores } from '@/data/stores';
import { trackStoreLink } from '@/lib/events';
import { goToSection } from '@/lib/focus';
import { Link, isModified, routes } from '@/lib/router';
import { StoreLogo } from './StoreLogo';

/** A store's logo on white. Nike's file here is wider than the one in the lists. */
export const LogoTile = ({ domain }: { domain: string }) => (
  <span className="logo-tile">
    {domain === 'nike.com' ? (
      <img className="logo" src="/logos/light/nike.com.webp" alt="" width={146} height={80} />
    ) : (
      <StoreLogo name="" domain={domain} onWhite eager />
    )}
  </span>
);

export function Breadcrumb({ domain, name }: { domain: string; name: string }) {
  const category = knownStores().find((store) => store.domain === domain)?.category;
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link to={routes.stores()}>Stores</Link>
        </li>
        {category && (
          <li>
            <Link to={routes.stores(category)}>{categoryName(category)}</Link>
          </li>
        )}
        <li aria-current="page">{name}</li>
      </ol>
    </nav>
  );
}

const jumpTo = (id: string) => (e: MouseEvent) => {
  if (isModified(e)) return;
  e.preventDefault();
  goToSection(id);
};

const SECTIONS = [
  ['codes', 'Codes'],
  ['deals', 'Best deals'],
  ['reviews', 'Reviews'],
] as const;

export const JumpLinks = ({ hasCodes }: { hasCodes: boolean }) => (
  <nav className="jump-links" aria-label="On this page">
    {SECTIONS.filter(([id]) => hasCodes || id !== 'codes').map(([id, label]) => (
      <a key={id} href={`#${id}`} onClick={jumpTo(id)}>
        {label}
      </a>
    ))}
  </nav>
);

/** Savings without a code, from the store's own site. */
export const BestDeals = ({ name, deals }: { name: string; deals: Deal[] }) => (
  <section className="deals" id="deals" aria-labelledby="deals-title">
    <h2 id="deals-title">Best deals</h2>
    <p>On {name}’s own site, no code needed</p>
    <ul>
      {deals.map(({ saves, action, who, url }) => (
        <li key={action}>
          <a href={url} target="_blank" rel="noopener" onClick={() => trackStoreLink(url)}>
            <b>{saves}</b>
            <span>
              {action}
              {who && <small>{who}</small>}
            </span>
            <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
            <span className="sr"> (opens another site)</span>
          </a>
        </li>
      ))}
    </ul>
  </section>
);

const FIVE = [1, 2, 3, 4, 5];
/** Two at first, so they never push anything else away. */
const REVIEWS_AT_FIRST = 2;

export function Reviews({ reviews }: { reviews: Review[] }) {
  const id = useId();
  const [showAll, setShowAll] = useState(false);
  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Reviews</h2>
      <p className="reviews-note">These reviews are examples.</p>
      <ul id={id}>
        {(showAll ? reviews : reviews.slice(0, REVIEWS_AT_FIRST)).map((review) => (
          <li key={review.author}>
            <p className="review-stars" role="img" aria-label={`${review.stars} out of 5 stars`}>
              {FIVE.map((n) => (
                <Star
                  key={n}
                  size={17}
                  weight="fill"
                  data-on={n <= review.stars || undefined}
                  aria-hidden="true"
                />
              ))}
            </p>
            <blockquote>{review.text}</blockquote>
            <p className="review-by">
              <b>{review.author}</b> {review.on}
            </p>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn line"
        aria-expanded={showAll}
        aria-controls={id}
        onClick={() => setShowAll(!showAll)}
      >
        {showAll ? 'See fewer reviews' : 'See more reviews'}
      </button>
    </section>
  );
}

/** The average of the reviews on the page, and the way down to them. */
export function Rating({ reviews }: { reviews: Review[] }) {
  const average = reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length;
  const stars = FIVE.map((n) => <Star key={n} size={17} weight="fill" />);
  return (
    <a className="rating" href="#reviews" onClick={jumpTo('reviews')}>
      <b>{average.toFixed(1)}</b>
      <span className="sr"> out of 5, </span>
      <span className="rating-stars" aria-hidden="true">
        {stars}
        <span style={{ width: `${(average / 5) * 100}%` }}>{stars}</span>
      </span>
      <u>{reviews.length} reviews</u>
    </a>
  );
}
