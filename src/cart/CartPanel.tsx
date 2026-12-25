/** Between a cart arriving and an answer: reading the picture, saying why it couldn't, or asking for what's missing. */
import { X } from '@phosphor-icons/react/dist/csr/X';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { STORES } from '@/data/offers';
import { revealIfAway } from '@/lib/focus';
import { formatMoney } from '@/lib/money';
import { navigate, routes } from '@/lib/router';
import { CrocsForm, SubtotalForm, VistaPrintForm } from './CartForms';
import { setDraft } from './draft';
import type { NikeCart, SephoraCart } from './matchCodes';
import { BesidePicture } from './OwnPicture';
import type { Cart, Problem } from './useCart';

type HeadingRef = RefObject<HTMLHeadingElement | null>;
interface PartProps {
  cart: Cart;
  heading: HeadingRef;
}

/** The store's name, and what it calls its cart. */
const names = (domain: string) => {
  const { name, cart } = STORES[domain]!;
  return { name, label: cart?.label ?? 'cart' };
};

export function CartPanel({ cart }: { cart: Cart }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  const { step } = cart;
  // What was pressed is gone, so the keyboard starts at the new heading.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    revealIfAway(panel.current, 'nearest');
  }, [step.name]);
  return (
    <section
      className="panel cart-panel"
      ref={panel}
      aria-label="Codes for my cart"
      aria-busy={step.name === 'reading' || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape') cart.clear();
      }}
    >
      <button
        type="button"
        className="ic shut"
        onClick={cart.clear}
        aria-label="Close and go back to the codes"
      >
        <X size={20} weight="bold" aria-hidden="true" />
      </button>
      {step.name === 'reading' && (
        <Reading cart={cart} heading={heading} progress={step.progress} />
      )}
      {step.name === 'problem' && (
        <PictureProblem cart={cart} heading={heading} problem={step.problem} />
      )}
      {step.name === 'asking' && (
        <Question cart={cart} heading={heading} checking={!!step.checking} />
      )}
    </section>
  );
}

const Heading = ({ heading, children }: { heading: HeadingRef; children: ReactNode }) => (
  <h2 ref={heading} tabIndex={-1}>
    {children}
  </h2>
);

function Reading({ cart, heading, progress }: PartProps & { progress: number }) {
  const title = `Reading your ${names(cart.domain).label}`;
  return (
    <>
      <Heading heading={heading}>{title}</Heading>
      <BesidePicture picture={cart.picture}>
        <div
          className="reading-bar"
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <i style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
        </div>
      </BesidePicture>
    </>
  );
}

function explain(problem: Problem, name: string, label: string): [title: string, text: string] {
  switch (problem.kind) {
    case 'other-store':
      return [`This looks like ${names(problem.store).name}`, `These are the ${name} codes.`];
    case 'has-code':
      return [
        'There’s already a code on this cart',
        'Take it off at the store, then upload your cart again to compare.',
      ];
    case 'unreadable':
      return ['We couldn’t read that picture', 'Try another one, or enter it manually.'];
    case 'no-subtotal':
      return [
        'We couldn’t find a subtotal',
        `Scroll to the order summary in your ${name} ${label}, then share it again.`,
      ];
  }
}

function PictureProblem({ cart, heading, problem }: PartProps & { problem: Problem }) {
  const { name, label } = names(cart.domain);
  const [title, text] = explain(problem, name, label);
  const otherStore = problem.kind === 'other-store' ? problem.store : null;
  return (
    <>
      <Heading heading={heading}>{title}</Heading>
      <BesidePicture picture={cart.picture}>
        <p className="cart-note">{text}</p>
        <p className="row">
          {otherStore ? (
            <button
              type="button"
              className="btn line"
              onClick={() => {
                setDraft({ picture: cart.picture, store: otherStore });
                navigate(routes.store(otherStore));
              }}
            >
              See {names(otherStore).name} codes
            </button>
          ) : (
            <button type="button" className="btn line" onClick={cart.openMenu}>
              Share my cart again
            </button>
          )}
          <button type="button" className="t" onClick={cart.enterByHand}>
            {otherStore ? `It’s my ${name} ${label}` : 'Enter it manually'}
          </button>
        </p>
      </BesidePicture>
    </>
  );
}

const BUYING: [SephoraCart['buying'], string][] = [
  ['foundation', 'Foundation'],
  ['skincare', 'Skincare'],
  ['fragrance', 'Full-size fragrance'],
  ['other', 'Something else'],
];
const LABELED: [NikeCart['labeled'], string][] = [
  ['all', 'All of them'],
  ['some', 'Some'],
  ['none', 'None'],
];

function Question({ cart, heading, checking }: PartProps & { checking: boolean }) {
  const { domain, known, picture, submit } = cart;
  const { name, label } = names(domain);
  switch (domain) {
    case 'vistaprint.com':
      return (
        <>
          <Heading heading={heading}>
            {!checking
              ? 'What does your cart say?'
              : known.products
                ? 'Is this right?'
                : 'How many different products?'}
          </Heading>
          <VistaPrintForm
            known={known}
            picture={picture}
            onSubmit={submit}
            onTrySample={() => void cart.trySample('both')}
          />
        </>
      );
    case 'sephora.com':
      return (
        <PickOne
          heading={heading}
          picture={picture}
          question="What are you buying?"
          options={BUYING}
          onPick={(buying) =>
            submit({
              store: domain,
              buying,
              price: known.price,
              onlyProduct: known.onlyProduct,
            })
          }
        />
      );
    case 'nike.com':
      return (
        <PickOne
          heading={heading}
          picture={picture}
          question="Which items are marked “Extra 25% off”?"
          reason={
            known.subtotal &&
            `If all of them are, the 25% code takes about ${formatMoney(Math.round(known.subtotal * 0.25))} off your ${formatMoney(known.subtotal)} bag.`
          }
          options={LABELED}
          onPick={(labeled) => submit({ store: domain, labeled, subtotal: known.subtotal })}
        />
      );
    default:
      return (
        <>
          <Heading heading={heading}>
            {checking ? 'Is this right?' : `What’s in your ${name} ${label}?`}
          </Heading>
          <BesidePicture picture={picture}>
            {domain === 'doordash.com' || domain === 'adidas.com' ? (
              <SubtotalForm store={domain} known={known} onSubmit={submit} />
            ) : (
              <CrocsForm known={known} onSubmit={submit} />
            )}
          </BesidePicture>
        </>
      );
  }
}

function PickOne<T extends string>({
  heading,
  picture,
  question,
  reason,
  options,
  onPick,
}: {
  heading: HeadingRef;
  picture?: File;
  question: string;
  reason?: ReactNode;
  options: [T, string][];
  onPick: (option: T) => void;
}) {
  return (
    <>
      <Heading heading={heading}>{question}</Heading>
      <BesidePicture picture={picture}>
        {reason && <p className="cart-note">{reason}</p>}
        <div className="opts" role="group" aria-label={question}>
          {options.map(([option, label]) => (
            <button type="button" className="btn line" key={option} onClick={() => onPick(option)}>
              {label}
            </button>
          ))}
        </div>
      </BesidePicture>
    </>
  );
}
