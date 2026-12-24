/** Small pieces every offer shares: whose word it is, what the order needs, and where a link goes. */
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { SealCheck } from '@phosphor-icons/react/dist/csr/SealCheck';
import { UserCheck } from '@phosphor-icons/react/dist/csr/UserCheck';
import { isRestriction, type ProofSource } from '@/data/offers';

export const ExternalIcon = ({
  size = 15,
  opens = 'another site',
}: {
  size?: number;
  opens?: string;
}) => (
  <>
    <ArrowUpRight size={size} weight="bold" aria-hidden="true" />
    <span className="sr"> (opens {opens})</span>
  </>
);

/** One mark for each source: a filled seal for a checkout test, an outlined one for the community, and a person for a shopper's report. */
export const ProofMark = ({ by, size = 19 }: { by: ProofSource; size?: number }) =>
  by === 'shopper' ? (
    <UserCheck size={size} weight="bold" aria-hidden="true" />
  ) : (
    <SealCheck size={size} weight={by === 'test' ? 'fill' : 'bold'} aria-hidden="true" />
  );

export const Tags = ({ list }: { list: string[] }) => (
  <ul className="tags">
    {list.map((tag) => (
      <li key={tag} data-rule={isRestriction(tag) || undefined}>
        {tag}
      </li>
    ))}
  </ul>
);
