/**
 * The store pages' offers: codes as full coupons, the store's own sales, and the codes with less behind them.
 * Every coupon says who can use the code, what the order needs and what's left out before anything is pressed. Opening it lists what the code works on, what it doesn't, and what nobody has confirmed.
 */
import { CalendarBlank } from '@phosphor-icons/react/dist/csr/CalendarBlank';
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Clock } from '@phosphor-icons/react/dist/csr/Clock';
import { Question } from '@phosphor-icons/react/dist/csr/Question';
import { Users } from '@phosphor-icons/react/dist/csr/Users';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XCircle } from '@phosphor-icons/react/dist/csr/XCircle';
import { Fragment, useId, type ReactNode, type Ref } from 'react';
import { PROOF_LABEL, type Code, type Eligibility, type MinorCode, type Sale } from '@/data/offers';
import { trackStoreLink } from '@/lib/events';
import { ExternalIcon, ProofMark, Tags } from './OfferParts';

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Several steps read as one range here, like "15-25% off". Each step is spelled out beside it. */
function amountRange(steps: Code['steps']) {
  const [first, last] = [steps[0][0], steps[steps.length - 1][0]].map((x) => x.replace(' off', ''));
  if (steps.length === 1) return steps[0][0];
  return first[0] === '$' ? `${first}-${last.slice(1)} off` : `${parseInt(first)}-${last} off`;
}

/** The amount, set large. A heading beside it says the same thing to a screen reader. */
function Amount({ text }: { text: string }) {
  const parts = /^(Up to )?(\S+) off$/.exec(text);
  return parts ? (
    <p className="big" aria-hidden="true">
      {parts[1] && <small>Up to</small>}
      <b data-long={parts[2].length > 5 || undefined}>{parts[2]}</b>
      <span>off</span>
    </p>
  ) : (
    <p className="big" data-words="" aria-hidden="true">
      {text}
    </p>
  );
}

const YesIcon = () => <CheckCircle size={17} weight="bold" aria-hidden="true" />;
const AskIcon = () => <WarningCircle size={17} weight="bold" aria-hidden="true" />;
const NoIcon = () => <XCircle size={17} weight="bold" aria-hidden="true" />;
const UnknownIcon = () => <Question size={17} weight="bold" aria-hidden="true" />;

/** A check means nothing stands in the way, an exclamation mark means there's something to meet, and a cross is what it leaves out. */
const EligibilityTags = ({ is, more }: { is: Eligibility; more: string[] }) => (
  <ul className="tags">
    <li data-is={is.limited ? 'ask' : 'yes'} data-rule={is.limited}>
      {is.limited ? <AskIcon /> : <YesIcon />}
      {is.limited ? `${is.who} only` : is.who}
    </li>
    <li data-is={is.minimum ? 'ask' : 'yes'} data-rule={is.minimum ? true : undefined}>
      {is.minimum ? <AskIcon /> : <YesIcon />}
      {is.minimum ? `${is.minimum}+ orders` : 'No minimum'}
    </li>
    <li data-is="no" data-rule>
      <NoIcon />
      Excludes {is.excludes[0].toLowerCase()}
    </li>
    {more.map((tag) => (
      <li key={tag}>{tag}</li>
    ))}
  </ul>
);

export function EligibilityLists({ is }: { is: Eligibility }) {
  const groups = [
    { kind: 'yes', title: 'Works on', items: is.worksOn, Icon: YesIcon },
    { kind: 'no', title: 'Doesn’t work on', items: is.excludes, Icon: NoIcon },
    { kind: 'gap', title: 'Not confirmed', items: is.unconfirmed, Icon: UnknownIcon },
  ];
  return (
    <div className="works">
      {groups.map(({ kind, title, items, Icon }) => (
        <div key={kind} data-is={kind}>
          <h4>{title}</h4>
          <ul>
            {items.map((item) => (
              <li key={item}>
                <Icon />
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export interface CouponProps {
  id?: string;
  store: string;
  offer: Code;
  /** The first one is marked as the top pick. */
  top?: boolean;
  /** The store turned it down. */
  refused?: boolean;
  /** The code and the button that uses it. */
  redeem: ReactNode;
  details: { open: boolean; toggle: () => void; content: ReactNode };
  /** What comes after they've tried it. */
  after?: ReactNode;
}

export function Coupon({ id, store, offer, top, refused, redeem, details, after }: CouponProps) {
  const detailsId = useId();
  const { steps, proof, uses, eligibility, look } = offer;
  return (
    <li id={id} data-out={refused || undefined} data-top={top || undefined}>
      <div className="cpn">
        {top && <p className="first">Top pick</p>}
        <div className="cpn-in">
          <div className="off">
            <Amount text={amountRange(steps)} />
            <div className="what">
              <div className="kinds">
                <p className="kind">Code</p>
                {proof && (
                  <p className="ok" data-by={proof.by}>
                    <ProofMark by={proof.by} />
                    {PROOF_LABEL[proof.by]}
                  </p>
                )}
              </div>
              <h3 data-n={steps.length}>
                {steps.length === 1 ? (
                  <>
                    <span className="sr">{steps[0][0]} </span>
                    {capitalize(steps[0][1])}
                  </>
                ) : (
                  steps.map(([amount, condition], i) => (
                    <Fragment key={amount}>
                      {i > 0 && <span className="sr">, </span>}
                      <span className="step">
                        <b>{amount}</b> {condition}
                      </span>
                    </Fragment>
                  ))
                )}
              </h3>
              <EligibilityTags is={eligibility} more={offer.tags} />
              {look && <LabelHint {...look} store={store} offerId={offer.id} />}
              <p className="meta">
                <span>
                  <Clock size={18} aria-hidden="true" />
                  {proof ? `Last worked ${proof.ago ?? proof.on}` : 'No dated result'}
                </span>
                {uses && (
                  <span>
                    <Users size={18} aria-hidden="true" />
                    Used {uses} times
                  </span>
                )}
                {eligibility.ends && (
                  <span>
                    <CalendarBlank size={18} aria-hidden="true" />
                    Ends {eligibility.ends}
                  </span>
                )}
              </p>
            </div>
          </div>
          {redeem}
          <button
            type="button"
            className="more"
            aria-expanded={details.open}
            aria-controls={detailsId}
            onClick={details.toggle}
          >
            <span>What’s eligible</span>
            <span className="gap">
              <Question size={16} weight="bold" aria-hidden="true" />
              {eligibility.unconfirmed.length} not confirmed
            </span>
            <CaretDown size={16} weight="bold" aria-hidden="true" />
            <span className="sr"> for {offer.code}</span>
          </button>
        </div>
      </div>
      {details.open && (
        <div className="details" id={detailsId}>
          {details.content}
        </div>
      )}
      {after}
    </li>
  );
}

/** For a code that only covers items carrying a label on the store's own pages. */
const LabelHint = ({
  label,
  link,
  store,
  offerId,
}: {
  label: string;
  link: string;
  store: string;
  offerId: string;
}) => (
  <div className="need">
    <p>
      Only styles marked <b className="tag">{label}</b>.{' '}
      <a
        className="in"
        href={link}
        target="_blank"
        rel="noopener"
        onClick={() => trackStoreLink(link, offerId)}
      >
        See which styles
        <ExternalIcon size={14} opens={store} />
      </a>
    </p>
  </div>
);

/** What the store takes off without a code. The button is an outline, because the filled ones copy. */
export function SaleRows({ store, sales }: { store: string; sales: Sale[] }) {
  if (!sales.length) return null;
  return (
    <section className="no-code" aria-labelledby="sales">
      <h2 className="sr" id="sales">
        {store} offers without a code
      </h2>
      <ul className="rows">
        {sales.map((sale) => (
          <SaleRow key={sale.amount + sale.url} {...sale} />
        ))}
      </ul>
    </section>
  );
}

function SaleRow({ amount, scope, tags, url, action }: Sale) {
  // "After your code" is about the order's size, not about what's discounted, so it belongs with the condition.
  const isTiming = scope?.startsWith('after');
  const title = isTiming ? undefined : scope;
  const conditions = isTiming ? tags.map((tag) => `${tag} ${scope}`) : tags;
  return (
    <li>
      <div className="cpn">
        <div className="cpn-in">
          <div className="off">
            <Amount text={amount} />
            <div className="what">
              <p className="kind">No code needed</p>
              <h3 className={title ? undefined : 'sr'}>
                <span className="sr">{amount} </span>
                {title && capitalize(title)}
              </h3>
              <Tags list={conditions.filter((tag) => tag !== 'No code needed')} />
            </div>
          </div>
          <div className="take">
            <a
              className="btn line"
              href={url}
              target="_blank"
              rel="noopener"
              onClick={() => trackStoreLink(url)}
            >
              {action}
              <ExternalIcon />
              <span className="sr">
                : {amount} {title}
              </span>
            </a>
          </div>
        </div>
      </div>
    </li>
  );
}

/** The codes with less behind them, at half the height. */
export function MinorCodeRows({
  listRef,
  codes,
  isRefused,
  redeem,
  after,
}: {
  listRef: Ref<HTMLUListElement>;
  codes: MinorCode[];
  isRefused: (id: string) => boolean;
  redeem: (offer: MinorCode) => ReactNode;
  after: (offer: MinorCode) => ReactNode;
}) {
  return (
    <ul className="sheet lesser" ref={listRef}>
      {codes.map((offer) => (
        <li key={offer.id} id={`offer-${offer.id}`} data-out={isRefused(offer.id) || undefined}>
          <div className="cpn">
            <div className="cpn-in">
              <div className="off">
                <Amount text={offer.amount} />
                <div className="what">
                  <h3 className="sr">{offer.amount}</h3>
                  {offer.tags ? <Tags list={offer.tags} /> : <p>{offer.note}</p>}
                  <p className="when" data-bad={offer.notWorking}>
                    {offer.notWorking && (
                      <WarningCircle size={16} weight="bold" aria-hidden="true" />
                    )}
                    {offer.lastUsed}
                  </p>
                </div>
              </div>
              {redeem(offer)}
            </div>
          </div>
          {after(offer)}
        </li>
      ))}
    </ul>
  );
}
