/**
 * How it went, under the coupon they took. The line waits until they've opened the store from here and come back, so a fresh copy has one next step and it's the store.
 * Pressing it opens four answers, and each answer says what to do next.
 */
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { useEffect, useRef } from 'react';
import { nextStep, type NextStep } from '@/data/nextSteps';
import type { Outcome, StoreVisit } from '@/hooks/useStoreVisit';
import { trackStoreLink } from '@/lib/events';
import { motionAllowed } from '@/lib/motion';
import { ExternalIcon } from './OfferParts';

const ANSWERS: [Outcome, string][] = [
  ['saved', 'Saved money'],
  ['refused', 'Code was rejected'],
  ['same', 'Total stayed the same'],
  ['up', 'Total went up'],
];

export function OutcomePrompt({ visit, onCompare }: { visit: StoreVisit; onCompare: () => void }) {
  const { held, asking, outcome, back } = visit;
  const box = useRef<HTMLDivElement>(null);
  const previous = useRef({ asking: false, outcome });
  // Each press replaces what was pressed, so the keyboard moves to whatever took its place.
  useEffect(() => {
    const before = previous.current;
    previous.current = { asking, outcome };
    const closed = before.asking && !asking && !outcome;
    if (before.outcome === outcome && !asking && !closed) return;
    const target = closed
      ? document.querySelector<HTMLElement>(`#offer-${held?.id} .act`)
      : box.current?.querySelector<HTMLElement>(outcome ? 'b[tabindex]' : '.opts button');
    target?.focus({ preventScroll: true });
  }, [outcome, asking, held?.id]);

  if (!held) return null;
  const step = outcome && nextStep(held, outcome);
  return (
    <div ref={box}>
      {step ? (
        <div className="how">
          <p>
            {outcome === 'saved' && <CheckCircle size={20} weight="fill" aria-hidden="true" />}
            <b tabIndex={-1}>{step.title}</b> {step.body}
          </p>
          {step.action && (
            <NextAction action={step.action} offerId={held.id} onCompare={onCompare} />
          )}
          <button type="button" className="t" onClick={visit.ask}>
            Change answer
          </button>
        </div>
      ) : asking ? (
        <div className="how">
          <p id="outcome-question">
            <b>What happened with {held.code}?</b>
          </p>
          <div className="opts" role="group" aria-labelledby="outcome-question">
            {ANSWERS.map(([answer, label]) => (
              <button
                type="button"
                className="btn line"
                key={answer}
                onClick={() => visit.answer(answer)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="t" onClick={visit.notYet}>
            Haven’t tried it
          </button>
        </div>
      ) : back ? (
        <div className="how">
          <p>
            Tried {held.code}?{' '}
            <button type="button" className="t" onClick={visit.ask}>
              Tell us how it went
            </button>
          </p>
        </div>
      ) : null}
    </div>
  );
}

function NextAction({
  action,
  offerId,
  onCompare,
}: {
  action: NonNullable<NextStep['action']>;
  offerId: string;
  onCompare: () => void;
}) {
  switch (action.kind) {
    case 'compare':
      return (
        <button type="button" className="t" onClick={onCompare}>
          Compare my cart
        </button>
      );
    case 'link':
      return (
        <a
          className="t"
          href={action.url}
          target="_blank"
          rel="noopener"
          onClick={() => trackStoreLink(action.url, offerId)}
        >
          {action.label}
          <ExternalIcon />
        </a>
      );
    case 'try':
      return (
        <button type="button" className="t" onClick={() => goToOffer(action.id)}>
          Try {action.code}
        </button>
      );
  }
}

function goToOffer(id: string) {
  const offer = document.getElementById(`offer-${id}`);
  offer?.scrollIntoView({ block: 'center', behavior: motionAllowed() ? 'smooth' : 'auto' });
  offer?.querySelector<HTMLElement>('.act')?.focus({ preventScroll: true });
}
