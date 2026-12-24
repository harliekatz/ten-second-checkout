/** What to do after each result. The four stay apart because each needs a different next step. */
import type { Takeable } from '@/hooks/useCopyCode';
import type { Outcome } from '@/hooks/useStoreVisit';
import { STORES } from './offers';

export interface NextStep {
  title: string;
  body: string;
  action?:
    | { kind: 'compare' }
    | { kind: 'link'; label: string; url: string }
    /** Another code on the same page. */
    | { kind: 'try'; id: string; code: string };
}

const TRY_AFFBMSM = { kind: 'try', id: 'vp-affbmsm', code: 'AFFBMSM' } as const;
const TRY_NEW20 = { kind: 'try', id: 'vp-new20', code: 'NEW20' } as const;
const LABELED_STYLES = {
  kind: 'link',
  label: 'See labeled styles',
  url: STORES['nike.com']!.codes[0].label!.stylesUrl,
} as const;

const NIKE: Record<Outcome, NextStep> = {
  saved: { title: 'You’re all set.', body: '' },
  up: { title: 'Remove FINISH.', body: 'Then check that your earlier total is back.' },
  same: {
    title: 'FINISH only lowers labeled styles.',
    body: 'You can check out without it.',
    action: LABELED_STYLES,
  },
  refused: {
    title: 'Check the label on your item.',
    body: 'If it has the label, the code may have ended.',
    action: LABELED_STYLES,
  },
};

const VISTAPRINT_REFUSED: Record<string, NextStep> = {
  'vp-new20': {
    title: 'NEW20 is for first orders.',
    body: 'You may also need to sign in. If you’ve ordered before, AFFBMSM lists no first-order rule.',
    action: TRY_AFFBMSM,
  },
  'vp-savebig': {
    title: 'Check that your order is $100 or more.',
    body: 'You may also need to sign in. For a smaller order, AFFBMSM lists no minimum.',
    action: TRY_AFFBMSM,
  },
  'vp-affbmsm': {
    title: 'VistaPrint doesn’t publish this code’s rules.',
    body: 'If this is your first order, NEW20 is VistaPrint’s own offer.',
    action: TRY_NEW20,
  },
};

export function nextStep(offer: Takeable, outcome: Outcome): NextStep {
  if (offer.id === 'nike-finish') return NIKE[outcome];
  switch (outcome) {
    case 'saved':
      return { title: 'You’re all set.', body: '' };
    case 'up':
      return {
        title: `Remove ${offer.code}.`,
        body: 'It probably replaced a lower sale price, or took you below $100, where free delivery ends.',
        action: { kind: 'compare' },
      };
    case 'same':
      return {
        title: 'You can leave it off.',
        body:
          offer.id === 'vp-savebig'
            ? 'It starts at $100. It may also have replaced a discount worth the same.'
            : 'It may not cover your items, or it replaced a discount worth the same.',
        action: { kind: 'compare' },
      };
    case 'refused':
      return (
        VISTAPRINT_REFUSED[offer.id] ?? {
          title: 'Try a code with documented conditions.',
          body: 'AFFBMSM lists no minimum and no first-order rule.',
          action: TRY_AFFBMSM,
        }
      );
  }
}
