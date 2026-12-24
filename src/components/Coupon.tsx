/**
 * One code. It answers four questions in order: how much it saves, whether it applies, why to trust it and how to use it.
 * Anything that could rule someone out is always in sight. The full terms, the recent results and what to do if the store refuses it are one press away.
 */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { HourglassMedium } from '@phosphor-icons/react/dist/csr/HourglassMedium';
import { Prohibit } from '@phosphor-icons/react/dist/csr/Prohibit';
import { User } from '@phosphor-icons/react/dist/csr/User';
import { useId, type ReactNode } from 'react';
import type { Code } from '@/data/offers';
import { trackStoreLink } from '@/lib/events';
import { goToOffer } from '@/lib/focus';
import { LabeledStyle } from './LabeledStyle';
import { ExternalIcon } from './OfferParts';
import { Results, TrustLine } from './Results';

const FACT_ICON = { who: User, not: Prohibit, ends: HourglassMedium };

/** Longer than this and the amount is set a size smaller. */
const LONG_AMOUNT = 7;

export interface CouponProps {
  store: string;
  offer: Code;
  first: boolean;
  /** The shopper said the store turned it down. */
  refused?: boolean;
  /** The code and the button that uses it. */
  redeem: ReactNode;
  open: boolean;
  onToggle: () => void;
  /** What comes after they've tried it. */
  after?: ReactNode;
}

export function Coupon({
  store,
  offer,
  first,
  refused,
  redeem,
  open,
  onToggle,
  after,
}: CouponProps) {
  const detailsId = useId();
  const { headline, label } = offer;
  return (
    <li id={`offer-${offer.id}`} data-out={refused || undefined}>
      <div className="cpn">
        <div
          className="cpn-in"
          data-look={label ? '' : undefined}
          data-open={open ? '' : undefined}
        >
          <h2 className="sum" data-long={headline.length > LONG_AMOUNT || undefined}>
            {headline}
          </h2>
          <Conditions store={store} offer={offer} />
          {label && <LabeledStyle store={store} example={label.example} />}
          <TrustLine {...offer.trust} />
          <div className="stub">
            {redeem}
            {first && <p className="paid">We may earn a commission.</p>}
          </div>
          <button
            type="button"
            className="det"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={onToggle}
          >
            Terms and recent results
            <span className="sr"> for {offer.code}</span>
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
          {open && <Details id={detailsId} offer={offer} />}
        </div>
      </div>
      {after}
    </li>
  );
}

const Conditions = ({ store, offer }: { store: string; offer: Code }) => (
  <div className="cond">
    <p className="deal">
      {offer.label ? (
        <>
          Only on {store} styles with <b>this label</b> under the price.{' '}
          <a
            className="in"
            href={offer.label.stylesUrl}
            target="_blank"
            rel="noopener"
            onClick={() => trackStoreLink(offer.label!.stylesUrl, offer.id)}
          >
            See styles
            <span className="sr"> on {store}’s sale page</span>
            <ExternalIcon />
          </a>
        </>
      ) : (
        offer.condition
      )}
    </p>
    {offer.steps && (
      <ul className="steps">
        {offer.steps.map(([amount, condition]) => (
          <li key={condition}>
            <b>{amount}</b> {condition}
          </li>
        ))}
      </ul>
    )}
    {offer.facts && (
      <ul className="facts">
        {offer.facts.map(({ kind, text }) => {
          const Icon = FACT_ICON[kind];
          return (
            <li key={text} data-is={kind}>
              <Icon size={17} weight="bold" aria-hidden="true" />
              {text}
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

const Details = ({ id, offer }: { id: string; offer: Code }) => {
  const { terms, results, ifRefused, tryNext } = offer;
  return (
    <div className="all" id={id}>
      <section>
        <h3>Terms</h3>
        <dl>
          {terms.map(([term, answer]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h3>Recent results</h3>
        <Results list={results} />
      </section>
      <section>
        <h3>If it’s refused</h3>
        <p>{ifRefused}</p>
        {tryNext && (
          <button type="button" className="t" onClick={() => goToOffer(tryNext.id)}>
            Go to {tryNext.code}
          </button>
        )}
      </section>
    </div>
  );
};
