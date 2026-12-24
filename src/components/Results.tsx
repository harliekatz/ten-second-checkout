/** How strong the evidence is, and the results behind it. */
import { CheckCircle } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { Clock } from '@phosphor-icons/react/dist/csr/Clock';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { XCircle } from '@phosphor-icons/react/dist/csr/XCircle';
import type { Result, Trust } from '@/data/offers';
import { VerifyLink } from './Layout';

const TRUST_ICON = { good: SealCheck, mixed: WarningCircle, none: Clock };

/** The mark changes with the strength of the evidence, and so does the wording, so it never depends on color. */
export function TrustLine({ level, text }: Trust) {
  const Icon = TRUST_ICON[level];
  return (
    <p className="ev" data-is={level}>
      <span>
        <Icon size={18} weight={level === 'none' ? 'regular' : 'fill'} aria-hidden="true" />
        {text}
      </span>
    </p>
  );
}

export const Results = ({ list }: { list: Result[] }) => (
  <>
    <ul className="results">
      {list.map(({ worked, cart, outcome, by, when }) => {
        const Icon = worked ? CheckCircle : XCircle;
        return (
          <li key={cart + when} data-ok={worked || undefined}>
            <Icon size={18} weight="fill" aria-hidden="true" />
            <div>
              <b>{cart}</b> <span className="sr">{worked ? 'worked: ' : 'didn’t work: '}</span>
              <span>{outcome}</span>
              <small>
                {by}, {when}
              </small>
            </div>
          </li>
        );
      })}
    </ul>
    <VerifyLink />
  </>
);
