/** The codes with less behind them, one press away. */
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown';
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { MinorCode } from '@/data/offers';
import { openSections, returningVisit } from '@/hooks/useReturn';

export function MoreCodes({
  codes,
  heldId,
  redeem,
  after,
}: {
  codes: MinorCode[];
  /** The code they took. If it's one of these, the list starts open. */
  heldId?: string;
  redeem: (offer: MinorCode) => ReactNode;
  /** What comes after they've tried it. */
  after: ReactNode;
}) {
  const listId = useId();
  const [open, setOpen] = useState(
    () => !!returningVisit()?.allCodes || codes.some((c) => c.id === heldId),
  );
  useEffect(() => {
    openSections.allCodes = open;
    return () => {
      openSections.allCodes = false;
    };
  }, [open]);
  return (
    <section className="less">
      <button
        type="button"
        className="btn line"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Hide' : 'Show'} {codes.length} more codes
        <CaretDown size={14} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <ul id={listId}>
          {codes.map((offer) => (
            <li key={offer.id} id={`offer-${offer.id}`}>
              <div>
                <b>{offer.amount}</b>
                <span>{offer.tags?.join(', ') ?? offer.note}</span>
                <small data-bad={offer.notWorking}>
                  {offer.notWorking && <WarningCircle size={15} weight="fill" aria-hidden="true" />}
                  {offer.lastUsed}
                </small>
              </div>
              {redeem(offer)}
              {heldId === offer.id && after}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
