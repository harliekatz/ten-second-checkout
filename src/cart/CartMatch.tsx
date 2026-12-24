/**
 * Which of a store's codes fit this cart, from one answer. Used where a total can't be worked out: Nike's code depends on a label, Sephora's on what's being bought, and Crocs' on a minimum.
 * It sorts the codes by the conditions on record. It doesn't promise a code will work, and it doesn't hide the others, which are all still in the list below.
 */
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { useState, type FormEvent, type ReactNode } from 'react';
import { DollarField } from '@/components/DollarField';
import type { Code } from '@/data/offers';
import type { HeadingRef } from './CartPanel';
import { formatMoney, type Cents } from './compareCodes';
import { OwnScreenshot } from './OwnScreenshot';

interface Answer {
  label: string;
  /** Left out when no code fits. */
  code?: string;
  advice: string;
}

const QUESTIONS: Record<string, { question: string; answers: Answer[] } | undefined> = {
  'nike.com': {
    question: 'Is your item marked “Extra 25% off”?',
    answers: [
      { label: 'Yes', code: 'FINISH', advice: 'FINISH covers items marked that way.' },
      { label: 'No', advice: 'FINISH won’t lower your total. You can check out without it.' },
    ],
  },
  'sephora.com': {
    question: 'What are you buying?',
    answers: [
      {
        label: 'Foundation',
        code: 'GRK4DB3K',
        advice: 'For select Beauty Insider members. Sign in first.',
      },
      {
        label: 'Full-size fragrance',
        code: 'SAVESCENTS',
        advice: 'Sign in to Beauty Insider first.',
      },
      {
        label: 'Something else',
        code: 'GIFTNOW',
        advice: 'Sign in, then choose Same-Day or Fast Delivery.',
      },
    ],
  },
};

const minimumOf = (offer: Code): Cents => Number(offer.minimum?.replace('$', '') ?? 0) * 100;

interface MatchProps {
  name: string;
  codes: Code[];
  heading: HeadingRef;
  picture?: File;
  redeem: (offer: Code) => ReactNode;
}

export function CartMatch({ domain, ...props }: MatchProps & { domain: string }) {
  const { name, codes, heading, picture } = props;
  const asked = QUESTIONS[domain];
  // Nothing to match: say so beside their picture, and leave the page's own answer under it.
  if (!codes.length)
    return (
      <>
        <h2 ref={heading} tabIndex={-1}>
          No {name} codes to match yet.
        </h2>
        <div className="check">
          {picture && <OwnScreenshot file={picture} />}
          <p className="lead">
            {domain === 'apple.com'
              ? 'The other ways to save are below.'
              : 'Try one of the stores below.'}
          </p>
        </div>
      </>
    );
  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        {asked ? asked.question : `What’s your ${name} subtotal?`}
      </h2>
      <div className="check" data-alone={!picture || undefined}>
        {picture && <OwnScreenshot file={picture} />}
        <div>
          {asked ? <MatchByAnswer {...asked} {...props} /> : <MatchBySubtotal {...props} />}
        </div>
      </div>
    </>
  );
}

function MatchByAnswer({
  question,
  answers,
  codes,
  redeem,
}: MatchProps & { question: string; answers: Answer[] }) {
  const [picked, setPicked] = useState<Answer | null>(null);
  const offer = picked && codes.find((c) => c.code === picked.code);
  return (
    <>
      <div className="opts" role="group" aria-label={question}>
        {answers.map((answer) => (
          <button
            type="button"
            className="btn line"
            key={answer.label}
            aria-pressed={picked === answer}
            onClick={() => setPicked(answer)}
          >
            {answer.label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {offer ? (
          <ul className="fits">
            <Match offer={offer} fits advice={picked.advice} redeem={redeem} />
          </ul>
        ) : (
          picked && <p className="none">{picked.advice}</p>
        )}
      </div>
    </>
  );
}

function MatchBySubtotal({ codes, redeem }: MatchProps) {
  const [subtotal, setSubtotal] = useState<Cents>();
  const [submitted, setSubmitted] = useState<Cents>();
  const [tried, setTried] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (subtotal) setSubmitted(subtotal);
  };
  return (
    <>
      <form className="sub" noValidate onSubmit={submit}>
        <DollarField
          label="Subtotal"
          value={subtotal}
          error={tried && !subtotal ? 'Add the subtotal from your cart.' : undefined}
          onChange={setSubtotal}
        />
        <button type="submit" className="btn">
          Show my codes
        </button>
      </form>
      <div aria-live="polite">
        {submitted && (
          <ul className="fits">
            {sortByFit(codes, submitted).map((offer) => {
              const minimum = minimumOf(offer);
              const fits = submitted >= minimum;
              const advice = !fits
                ? `Add ${formatMoney(minimum - submitted)} to use it.`
                : minimum
                  ? `Your ${formatMoney(submitted)} order reaches the ${formatMoney(minimum)} minimum.`
                  : 'No minimum.';
              return (
                <Match key={offer.code} offer={offer} fits={fits} advice={advice} redeem={redeem} />
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

/** What a code could take off this order. It only decides the order they're listed in and is never shown, because some items may not count. */
function estimate({ amount }: Code, subtotal: Cents): Cents {
  const value = Number(/\d+/.exec(amount)?.[0] ?? 0);
  return amount.startsWith('$') ? value * 100 : (subtotal * value) / 100;
}

/** The codes the order qualifies for come first, the one that could save the most at the top. Then the ones it's closest to. */
export function sortByFit(codes: Code[], subtotal: Cents) {
  const score = (offer: Code) =>
    subtotal >= minimumOf(offer) ? estimate(offer, subtotal) : -minimumOf(offer);
  return [...codes].sort((a, b) => score(b) - score(a));
}

const Match = ({
  offer,
  fits,
  advice,
  redeem,
}: {
  offer: Code;
  fits: boolean;
  advice: string;
  redeem: (offer: Code) => ReactNode;
}) => (
  <li data-fits={fits || undefined}>
    <div>
      <h3>
        {offer.amount} <span>{offer.scope}</span>
      </h3>
      <p>
        {fits && <CheckCircle size={17} weight="fill" aria-hidden="true" />}
        {advice}
      </p>
    </div>
    {fits && redeem(offer)}
  </li>
);
