/**
 * How codes are verified, in the order someone would ask: what gets checked, what a label means, why a code can still be refused, what happens when it fails, who pays, and who runs it.
 * It's from SimplyCodes' own pages (how-it-works, about, how-we-make-money), read Dec 24, 2026, in other words. SAVE20 and the receipts are examples.
 */
import type { Icon } from '@phosphor-icons/react';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { Clock } from '@phosphor-icons/react/dist/csr/Clock';
import { HourglassMedium } from '@phosphor-icons/react/dist/csr/HourglassMedium';
import { LockSimple } from '@phosphor-icons/react/dist/csr/LockSimple';
import { Prohibit } from '@phosphor-icons/react/dist/csr/Prohibit';
import { PuzzlePiece } from '@phosphor-icons/react/dist/csr/PuzzlePiece';
import { Receipt } from '@phosphor-icons/react/dist/csr/Receipt';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { ShoppingCartSimple } from '@phosphor-icons/react/dist/csr/ShoppingCartSimple';
import { Tag } from '@phosphor-icons/react/dist/csr/Tag';
import { Ticket } from '@phosphor-icons/react/dist/csr/Ticket';
import { Trophy } from '@phosphor-icons/react/dist/csr/Trophy';
import { User } from '@phosphor-icons/react/dist/csr/User';
import { UserCheck } from '@phosphor-icons/react/dist/csr/UserCheck';
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree';
import { useEffect, useState, type ReactNode } from 'react';
import { IconList, type IconPoint } from '@/components/IconList';
import { Footer, Header } from '@/components/Layout';
import { StoreLogo } from '@/components/StoreLogo';
import { Scale, VERIFIED_MEANS } from '@/components/Verification';
import { RECEIPTS, type CheckoutReceipt } from '@/data/receipts';
import { formatExact } from '@/lib/money';
import { Link, routes } from '@/lib/router';

const To = () => <ArrowRight size={14} weight="bold" aria-label="to" />;

/** What's done to a code, and what came of it for one code. */
const CHECKS: { icon: Icon; name: string; text: string; result: ReactNode; meaning: string }[] = [
  {
    icon: ShoppingCartSimple,
    name: 'We try it in a real cart',
    text: 'We add an item at the store, enter the code and read the new total.',
    result: (
      <>
        <s>$85.00</s>
        <To />
        $68.00
      </>
    ),
    meaning: 'The total dropped',
  },
  {
    icon: UsersThree,
    name: 'Shoppers confirm it',
    text: 'They report whether it worked on their own order. No single report decides.',
    result: '3 of 4',
    meaning: 'said it worked',
  },
  {
    icon: PuzzlePiece,
    name: 'Real checkouts back it up',
    text: 'When someone uses our extension, we see whether the code worked.',
    result: '47',
    meaning: 'real orders',
  },
];

/** Every label a code can have on a store's page. */
const LABELS: { question: string; labels: IconPoint[] }[] = [
  {
    question: 'Does it work?',
    labels: [
      [SealCheck, 'Verified', 'A shopper or community member confirmed it worked that day.'],
      [Clock, 'Last used', 'Someone tried it that day, but we don’t know if it worked.'],
    ],
  },
  {
    question: 'Which one first?',
    labels: [
      [Trophy, 'Top pick', 'The verified code that’s used most at that store.'],
      [
        ShoppingCartSimple,
        'Best for your cart',
        'The code that takes the most off the cart you uploaded.',
      ],
    ],
  },
];

const REASONS: IconPoint[] = [
  [Tag, 'Only certain products', 'It may leave out sale items or cover one category.'],
  [Receipt, 'A minimum order', 'Your cart has to reach a set amount first.'],
  [User, 'Only certain shoppers', 'Some are for members, students or first orders.'],
  [Ticket, 'One code per order', 'Many stores won’t combine it with another code.'],
];

const FAILURES: [name: string, text: ReactNode][] = [
  [
    'Shoppers say why',
    'Copied a code that didn’t work? Say what went wrong, and your note goes in its details with the date.',
  ],
  [
    'It comes down',
    'When a check shows the total no longer drops, the code loses its label and leaves the page.',
  ],
  [
    'One report isn’t enough',
    'Several shoppers have to say it failed, so a single mistake can’t remove a good code.',
  ],
  [
    'We say when there’s nothing',
    <>
      If a store has no working code, its page tells you, so you can stop looking.{' '}
      <Link to={routes.store('apple.com')}>See Apple’s page</Link>
    </>,
  ],
];

const NEVER_SOLD = ['A higher spot', 'A verified label', 'A newer date'];

const SECTIONS = [
  ['checks', 'Three checks'],
  ['labels', 'What each label means'],
  ['refused', 'Why a code can be refused'],
  ['fails', 'When a code stops working'],
  ['money', 'How we make money'],
  ['who', 'Who we are'],
  ['live', 'Live checkout receipts'],
] as const;

export function AboutPage() {
  useEffect(() => {
    document.title = 'About SimplyCodes';
  }, []);
  return (
    <>
      <Header />
      <main id="main" className="home about">
        <div className="wrap about-grid" id="verify">
          <div className="about-side">
            <h1>How codes are verified</h1>
            <p className="lead">{VERIFIED_MEANS}</p>
            <Scale />
            <SectionLinks />
          </div>
          <div className="about-main">
            <Section id="checks" title="Three checks behind every code">
              <Checks />
            </Section>
            <Section id="labels" title="What each label means">
              <p>The date beside a label is the day it happened.</p>
              <Labels />
            </Section>
            <Section id="refused" title="Why a working code can be refused">
              <p>
                We test on our own cart, not yours. A code can work there and still have a condition
                your order doesn’t meet.
              </p>
              <IconList className="reasons" points={REASONS} size={22} />
              <p className="about-privacy">
                <LockSimple size={18} weight="bold" aria-hidden="true" />A cart you upload is read
                on your device and never sent to us.
              </p>
            </Section>
            <Section id="fails" title="When a code stops working">
              <dl className="failures">
                {FAILURES.map(([name, text]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </Section>
            <Section id="money" title="How we make money">
              <p>
                The store pays us when you buy through our links. It’s never added to your price.
              </p>
              <div className="about-panel never-sold">
                <h3>Stores can’t pay for</h3>
                <ul>
                  {NEVER_SOLD.map((item) => (
                    <li key={item}>
                      <Prohibit size={19} weight="bold" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Section>
            <Section id="who" title="Who we are">
              <p>
                SimplyCodes launched in 2020. It’s part of Product.ai, a founder-owned company in
                Los Angeles.
              </p>
            </Section>
            <Receipts />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{title}</h2>
    {children}
  </section>
);

/** The part being read: the one crossing a line about a quarter of the way down the window. */
const READING_LINE = '-22% 0px -70% 0px';

function SectionLinks() {
  const [current, setCurrent] = useState<string>(SECTIONS[0][0]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
      },
      { rootMargin: READING_LINE },
    );
    for (const [id] of SECTIONS) observer.observe(document.getElementById(id)!);
    return () => observer.disconnect();
  }, []);
  return (
    <nav className="about-nav" aria-label="On this page">
      {SECTIONS.map(([id, label]) => (
        <a key={id} href={`#${id}`} aria-current={current === id || undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}

const Checks = () => (
  <div className="about-panel">
    <p className="example-code">
      <b>20% off</b>
      <span className="code-slip">SAVE20</span>
    </p>
    <ol>
      {CHECKS.map(({ icon: Icon, name, text, result, meaning }) => (
        <li key={name}>
          <Icon size={26} aria-hidden="true" />
          <div>
            <h3>{name}</h3>
            <p>{text}</p>
          </div>
          <p className="check-result">
            <b>{result}</b>
            {meaning}
          </p>
        </li>
      ))}
    </ol>
  </div>
);

const Labels = () => (
  <div className="label-groups">
    {LABELS.map(({ question, labels }) => (
      <div key={question}>
        <h3>{question}</h3>
        <dl>
          {labels.map(([Icon, label, meaning]) => {
            const isVerified = Icon === SealCheck;
            return (
              <div key={label} data-on={isVerified || undefined}>
                <dt>
                  <Icon size={18} weight={isVerified ? 'fill' : 'bold'} aria-hidden="true" />
                  {label}
                </dt>
                <dd>{meaning}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    ))}
  </div>
);

const RECEIPT_KINDS: Record<CheckoutReceipt['kind'], IconPoint> = {
  cart: [SealCheck, 'Code confirmed working', 'Cart check'],
  shopper: [UserCheck, 'Code confirmed working', 'Shopper checkout'],
  new: [HourglassMedium, 'New code submitted', 'Waiting on its first check'],
  removed: [Prohibit, 'Code removed', 'Total didn’t drop'],
};

const Receipts = () => (
  <section className="receipts" id="live" aria-labelledby="live-title">
    <h2 id="live-title">
      <i className="live-dot" aria-hidden="true" />
      Live checkout receipts
    </h2>
    <ul>
      {RECEIPTS.map(({ store, domain, kind, time, before, after }) => {
        const [Icon, title, source] = RECEIPT_KINDS[kind];
        return (
          <li key={`${domain} ${time}`} data-kind={kind}>
            <span className="receipt-logo">
              <StoreLogo name={store} domain={domain} scale={0.74} eager />
            </span>
            <span className="receipt-what">
              <b>
                <Icon size={19} weight="fill" aria-hidden="true" />
                {title}
              </b>
              <small>{source}</small>
            </span>
            <span className="receipt-when">
              {before && after && (
                <span>
                  <s>{formatExact(before)}</s>
                  <To />
                  <b>{formatExact(after)}</b>
                </span>
              )}
              <time dateTime="2026-12-24">Dec 24, {time} PT</time>
            </span>
          </li>
        );
      })}
    </ul>
  </section>
);
