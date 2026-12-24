/** What the three kinds of store page have in common. */
import type { ReactNode } from 'react';
import { codesElsewhere } from '@/data/offers';
import { describeCopy, useCopyCode } from '@/hooks/useCopyCode';
import { RedeemStrip } from './RedeemCode';
import { ScreenshotUpload } from './ScreenshotUpload';
import { StoreLogo } from './StoreLogo';

export const StoreHeading = ({
  name,
  domain,
  summary,
}: {
  name: string;
  domain: string;
  summary?: ReactNode;
}) => (
  <div className="who">
    <span className="who-logo">
      <StoreLogo name={name} domain={domain} />
    </span>
    <div>
      <h1 tabIndex={-1}>{name} promo codes</h1>
      {summary && <p>{summary}</p>}
    </div>
    <ScreenshotUpload store={domain} />
  </div>
);

/** No code to give is an answer too: they can stop looking. */
export const NoCodes = ({ body, asOf }: { body: string; asOf: string }) => (
  <div className="cpn zero">
    <div className="cpn-in">
      <div>
        <h2>No verified codes right now</h2>
        <p>{body}</p>
        <p className="fine">As of {asOf}</p>
      </div>
    </div>
  </div>
);

/** One quiet row at the end, for someone who's shopping around. */
export function CodesElsewhere({ domain }: { domain: string }) {
  const { result, stateOf, copyAndGo } = useCopyCode('elsewhere');
  const offers = codesElsewhere(domain);
  if (!offers.length) return null;
  return (
    <section className="elsewhere" aria-labelledby="elsewhere">
      <h2 id="elsewhere">Codes at other stores</h2>
      <ul className="strips" data-row="">
        {offers.map((offer) => (
          <RedeemStrip
            key={offer.code}
            offer={offer}
            copyState={stateOf(offer.code)}
            onRedeem={() => copyAndGo(offer.code)}
          />
        ))}
      </ul>
      <p className="sr" role="status">
        {describeCopy(result)}
      </p>
    </section>
  );
}
