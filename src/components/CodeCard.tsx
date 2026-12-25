/** One code: what it takes off, what it needs, the button, and what "See details" adds. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { Check } from '@phosphor-icons/react/dist/csr/Check';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import type { CodeFit } from '@/cart/matchCodes';
import { formatCount, hasEnded, hasSteps, isVerified, type Code } from '@/data/offers';
import { useLastCopied } from '@/hooks/useCopyCode';
import { track } from '@/lib/events';
import { LABEL_LENGTH, giveFeedback, useFeedback } from '@/lib/feedback';
import { formatMoney } from '@/lib/money';
import { meetsLimit, type FilterAnswers } from './CodeFilters';

/** What a cart's sentence already answers, so the card doesn't say it twice. */
const ANSWERED_BY: [limit: RegExp, sentence: RegExp][] = [
  [/first order/i, /first order/i],
  [/member/i, /member|picked your account/i],
  [/\$\d+(?:\+| min)/i, /under \$|more$/i],
  [/labeled/i, /label/i],
  [/full-price/i, /full-price|all on sale/i],
  [/select customers/i, /account qualifies/i],
  [/new users/i, /new to DoorDash/i],
  [/new customers/i, /first order/i],
];

/** "Only for foundation" under "20% off foundation" adds nothing, until it rules a cart out. */
const repeatsTitle = ({ fit, note }: CodeFit) =>
  fit === 'maybe' && /^(Only for|If you choose) /.test(note);

/** A title breaks between its parts and never inside one. */
const keepPartsTogether = (title: string) =>
  title
    .split(/(\S+-\S+|“.+”|\S+ off (?:\d+ items?|\d\+?|\$\d+),?)/)
    .map((part, i) => (i % 2 ? <span key={part}>{part}</span> : part));

/** Steps stay on one line. What they come off can be on the next. */
function Title({ title }: { title: string }) {
  const [steps, condition] = title.split(/ (?=at regular prices$)/);
  if (!condition) return <h3>{keepPartsTogether(title)}</h3>;
  return (
    <h3 data-two="">
      <span className="tiers">{keepPartsTogether(steps)}</span> <span>{condition}</span>
    </h3>
  );
}

/** One part to a line: 20% over OFF. */
function Amount({ amount }: { amount: string }) {
  const [, upTo, figure, rest] = /^(Up to )?(\S+) (.+)$/.exec(amount)!;
  return (
    <>
      {upTo && (
        <>
          <small>Up to</small>{' '}
        </>
      )}
      <b>{figure}</b> <b data-long={rest.length > 4 || undefined}>{rest}</b>
    </>
  );
}

export function CodeCard({
  code: offer,
  isTopPick,
  isOnlyCode,
  fit,
  answers,
  wasCopied,
  children: button,
}: {
  code: Code;
  isTopPick: boolean;
  isOnlyCode: boolean;
  /** How it suits their cart, once there is one. */
  fit?: CodeFit;
  answers: FilterAnswers;
  /** It's been copied in this tab. */
  wasCopied: boolean;
  children: ReactNode;
}) {
  const { code, title, status, on } = offer;
  const verified = isVerified(offer);
  const suits = fit?.fit === 'best' || fit?.fit === 'fits';
  const saves = suits && fit.off ? fit.off : undefined;
  const isBest = fit?.fit === 'best' && !isOnlyCode;
  const note = fit && !repeatsTitle(fit) ? fit.note : '';
  const limits = (offer.limits ?? []).filter(
    (limit) =>
      !ANSWERED_BY.some(([isLimit, isAnswer]) => isLimit.test(limit) && isAnswer.test(note)),
  );
  const ended = hasEnded(offer);
  const copied = useLastCopied() === code || wasCopied;
  const { footer, panel, cardProps } = useCardFooter(offer, copied);
  return (
    <li
      id={`t-${code}`}
      data-is={fit?.fit}
      data-move={code}
      data-head={isBest ? 'best' : isTopPick ? 'top' : undefined}
      data-steps={(hasSteps(offer) && !saves) || undefined}
    >
      <div className="code-card" {...cardProps}>
        {(isBest || isTopPick) && (
          <p className="top-pick">{isBest ? 'Best for your cart' : 'Top pick'}</p>
        )}
        <p className="code-amount" data-saves={saves ? '' : undefined}>
          {saves ? (
            <>
              <small>Saves about</small> <b>{formatMoney(saves)}</b>
            </>
          ) : (
            <Amount amount={offer.amount} />
          )}
        </p>
        <div className="code-offer">
          <Title title={title} />
          {note && (
            <p className="code-fit">
              {suits && <Check size={18} weight="bold" aria-hidden="true" />}
              <span>
                {suits && <span className="sr">Fits: </span>}
                {note}
              </span>
            </p>
          )}
          {(verified || limits.length > 0) && (
            <ul className="code-marks" aria-label={`About ${title}`}>
              {verified && (
                <li data-is="sure">
                  <SealCheck size={18} weight="fill" aria-hidden="true" />
                  {`Verified ${on ?? ''}`.trim()}
                </li>
              )}
              {limits.map((limit) =>
                meetsLimit(limit, answers) ? (
                  <li key={limit} data-is="met">
                    <Check size={15} weight="bold" aria-hidden="true" />
                    {limit}
                  </li>
                ) : (
                  <li key={limit} data-is="limit">
                    {limit}
                  </li>
                ),
              )}
            </ul>
          )}
          {/* A code nobody has confirmed still says when it was last used, because that's all there is to go on. */}
          {(status === 'used' || ended) && (
            <p className="code-meta">
              {status === 'used' && <span>Last used {on}</span>}
              {ended && (
                <>
                  {' '}
                  <span>Ended {offer.ends}</span>
                </>
              )}
            </p>
          )}
        </div>
        <div className="code-action">
          {button}
          {footer}
        </div>
        {panel}
      </div>
    </li>
  );
}

/** When it ends and how often it's been used, then anything else it takes. */
const allDetails = (offer: Code): [term: string, text: string][] => [
  ...(offer.ends && !hasEnded(offer) ? [['Ends', offer.ends] as [string, string]] : []),
  ['Times used', formatCount(offer.timesUsed)],
  ...offer.details,
];

/** A press that moved this far was a drag, to select text. */
const DRAG_DISTANCE = 6;

/**
 * The line under a code's button, and what it opens across the card: "See details" at one end, and "Did the code work?" at the other once the code has been copied.
 * The question never opens by itself, because coming back to this page doesn't mean the code was tried. No is a whole report. The label after it is optional.
 */
function useCardFooter(offer: Code, copied: boolean) {
  const { code, title } = offer;
  const id = useId();
  const feedback = useFeedback(code);
  const [open, setOpen] = useState<'details' | 'label' | null>(null);
  const answer = useRef<HTMLButtonElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const focusNext = useRef<'form' | 'answer' | null>(null);
  const pressedAt = useRef({ x: 0, y: 0 });
  /** The answer can be taken back in another tab, and then there's nothing to label. */
  const canLabel = !!feedback && !feedback.worked && !feedback.label;
  const showing = open === 'label' && !canLabel ? null : open;

  // What was pressed has gone or moved, so the keyboard goes to what took its place. On a touch screen that isn't the text box, so an optional question doesn't bring up the keys.
  useLayoutEffect(() => {
    if (focusNext.current === 'form' && matchMedia('(hover: hover)').matches)
      form.current?.querySelector('input')?.focus({ preventScroll: true });
    else if (focusNext.current) answer.current?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [open, feedback]);
  useEffect(() => {
    if (open) (details.current ?? form.current)?.scrollIntoView({ block: 'nearest' });
  }, [open]);

  const toggleDetails = () => {
    if (showing !== 'details') track('details_opened', code);
    setOpen(showing === 'details' ? null : 'details');
  };
  const onWorked = () => {
    focusNext.current = 'answer';
    if (open === 'label') setOpen(null);
    giveFeedback(code, { worked: true });
  };
  const onFailed = () => {
    focusNext.current = 'form';
    setOpen('label');
    giveFeedback(code, { worked: false });
  };
  const onLabel = (label: string) => {
    focusNext.current = 'answer';
    setOpen(null);
    giveFeedback(code, { worked: false, label });
  };
  const onUndo = () => {
    focusNext.current = 'answer';
    if (open === 'label') setOpen(null);
    giveFeedback(code, null);
  };

  const footer = (
    <div className="card-foot">
      {feedback ? (
        <span className="did-it-work">
          <span>
            {feedback.worked ? 'Thanks' : feedback.label ? 'Sent for review' : 'Reported'}
          </span>
          <button type="button" className="t" ref={answer} onClick={onUndo}>
            Undo<span className="sr"> {title}</span>
          </button>
        </span>
      ) : (
        copied && (
          <span className="did-it-work" role="group" aria-label={`Did the code work? ${title}`}>
            <span>Did the code work?</span>
            <button type="button" className="t" onClick={onWorked}>
              Yes
            </button>
            <button type="button" className="t" ref={answer} onClick={onFailed}>
              No
            </button>
          </span>
        )
      )}
      <button
        type="button"
        className="t"
        aria-expanded={showing === 'details'}
        aria-controls={showing === 'details' ? id : undefined}
        onClick={toggleDetails}
        data-see=""
      >
        <span>{showing === 'details' ? 'Hide details' : 'See details'}</span>
        <span className="sr"> {title}</span>
        <CaretDown size={13} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );

  const panel =
    showing === 'details' ? (
      <div className="card-panel" id={id} ref={details}>
        <dl>
          {allDetails(offer).map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    ) : (
      showing === 'label' && (
        <SuggestLabel
          id={id}
          form={form}
          title={title}
          onSend={onLabel}
          onClose={() => {
            focusNext.current = 'answer';
            setOpen(null);
          }}
        />
      )
    );

  /** A click anywhere on the card does what "See details" does, for a mouse. The button is there for a keyboard. Not on something with a job of its own, not while selecting text, and not while a label is being written. */
  const cardProps = {
    'data-opens': '',
    onMouseDown: (e: MouseEvent) => {
      pressedAt.current = { x: e.clientX, y: e.clientY };
    },
    onClick: (e: MouseEvent) => {
      const { x, y } = pressedAt.current;
      const dragged = Math.hypot(e.clientX - x, e.clientY - y) >= DRAG_DISTANCE;
      const hasOwnJob = (e.target as Element).closest(
        'a, button, input, label, .card-panel, .copy-blocked',
      );
      if (showing !== 'label' && e.detail < 2 && !dragged && !hasOwnJob) toggleDetails();
    },
  };
  return { footer, panel, cardProps };
}

/** A label the card should have had. The report is already in, so this can be left alone. */
function SuggestLabel({
  id,
  form,
  title,
  onSend,
  onClose,
}: {
  id: string;
  form: RefObject<HTMLFormElement | null>;
  title: string;
  onSend: (label: string) => void;
  onClose: () => void;
}) {
  const field = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [missing, setMissing] = useState(false);
  return (
    <form
      className="card-panel suggest"
      id={id}
      ref={form}
      aria-label={`Suggest a label for ${title}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const label = text.trim().replace(/\s+/g, ' ');
        if (label) {
          onSend(label);
          return;
        }
        setMissing(true);
        input.current?.focus();
      }}
    >
      <label htmlFor={field}>
        Suggest a label <span>(optional)</span>
      </label>
      <div className="suggest-row">
        <input
          id={field}
          ref={input}
          value={text}
          maxLength={LABEL_LENGTH}
          autoComplete="off"
          enterKeyHint="send"
          aria-invalid={missing || undefined}
          aria-describedby={`${field}-note`}
          onChange={(e) => {
            setText(e.target.value);
            setMissing(false);
          }}
        />
        <button type="submit" className="btn line">
          Send
        </button>
      </div>
      {missing ? (
        <p className="suggest-error" id={`${field}-note`} role="alert">
          Write a label first.
        </p>
      ) : (
        <p className="suggest-hint" id={`${field}-note`}>
          For example, “New customers only”. Our team reviews it before it’s added.
        </p>
      )}
    </form>
  );
}
