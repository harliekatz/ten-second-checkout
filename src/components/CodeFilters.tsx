/**
 * Filters for a store's codes. Nothing is hidden until someone says something about their order, and a code without a listed limit is never hidden.
 * The answers are kept in this tab. No amount is ever in an address or an event.
 */
import { useEffect, useId, useRef, useState } from 'react';
import type { Code } from '@/data/offers';
import type { Cents } from '@/lib/money';
import { animateChange } from '@/lib/motion';
import { readSession, writeSession } from '@/lib/session';
import { DollarField } from './DollarField';

export interface FilterAnswers {
  total?: Cents;
  member?: boolean;
  newCustomer?: boolean;
}

export const couldWork = ({ needs = {} }: Code, answers: FilterAnswers) => {
  const belowMinimum =
    needs.minimum !== undefined && answers.total !== undefined && answers.total < needs.minimum;
  return (
    !belowMinimum &&
    !(needs.member && answers.member === false) &&
    !(needs.newCustomer && answers.newCustomer === false)
  );
};

/** Whether an answer settles a limit on a card. "Select members" is the store's choice, so being a member doesn't. */
export function meetsLimit(limit: string, answers: FilterAnswers) {
  const minimum = /^\$(\d+)\+ orders$/.exec(limit)?.[1];
  if (minimum) return answers.total !== undefined && answers.total >= Number(minimum) * 100;
  if (limit === 'Members only') return answers.member === true;
  return /^New (customers|users) only$/.test(limit) && answers.newCustomer === true;
}

export function useFilterAnswers(domain: string) {
  const key = `filters:${domain}`;
  const [answers, setAnswers] = useState<FilterAnswers>(
    () => readSession<FilterAnswers>(key) ?? {},
  );
  const answer = (next: FilterAnswers) => {
    writeSession(key, next);
    animateChange(() => setAnswers(next));
  };
  return [answers, answer] as const;
}

/** Long enough to finish typing an amount before the list moves. */
const TYPING_PAUSE = 500;
const QUESTIONS = [
  ['member', 'Member'],
  ['newCustomer', 'New customer'],
] as const;
const YES_NO = [
  [true, 'Yes'],
  [false, 'No'],
] as const;

export function CodeFilters({
  codes,
  shownCount,
  answers,
  onAnswer,
}: {
  codes: Code[];
  shownCount: number;
  answers: FilterAnswers;
  onAnswer: (answers: FilterAnswers) => void;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(answers);
  useEffect(() => {
    latest.current = answers;
  }, [answers]);
  /** How many times it's been cleared. */
  const [round, setRound] = useState(0);
  useEffect(() => () => clearTimeout(typing.current), []);

  const onTotal = (total?: Cents) => {
    clearTimeout(typing.current);
    typing.current = setTimeout(() => {
      if (latest.current.total !== total) onAnswer({ ...latest.current, total });
    }, TYPING_PAUSE);
  };
  const clear = () => {
    clearTimeout(typing.current);
    setRound(round + 1);
    onAnswer({});
  };
  // Clear has gone with the line it was on, so the keyboard goes back to the first question.
  useEffect(() => {
    if (round)
      form.current?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
  }, [round]);

  return (
    <form
      className="filters"
      ref={form}
      aria-labelledby={`${id}-title`}
      noValidate
      onSubmit={(e) => e.preventDefault()}
    >
      <h2 id={`${id}-title`}>Filters</h2>
      <div className="filter-fields">
        {codes.some((code) => code.needs?.minimum) && (
          <DollarField key={round} label="Cart total" value={answers.total} onChange={onTotal} />
        )}
        {QUESTIONS.filter(([need]) => codes.some((code) => code.needs?.[need])).map(
          ([need, label]) => (
            <div key={need} role="group" aria-labelledby={`${id}-${need}`}>
              <p id={`${id}-${need}`}>{label}</p>
              <div className="yes-no">
                {YES_NO.map(([value, word]) => (
                  <button
                    type="button"
                    key={word}
                    aria-pressed={answers[need] === value}
                    onClick={() =>
                      onAnswer({
                        ...answers,
                        [need]: answers[need] === value ? undefined : value,
                      })
                    }
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          ),
        )}
      </div>
      {shownCount < codes.length && (
        <p className="filter-count">
          <span>
            {shownCount} of {codes.length} codes shown
          </span>
          <button type="button" className="t" onClick={clear}>
            Clear
          </button>
        </p>
      )}
    </form>
  );
}
