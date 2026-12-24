/** A style as the store's own page prints it, so a shopper knows what the label they're looking for looks like. */
import { useState } from 'react';
import type { LabeledExample } from '@/data/offers';

export function LabeledStyle({ store, example }: { store: string; example: LabeledExample }) {
  // The photo is the store's own and loads from its site. Without it, the words and the label still make the point.
  const [hasPhoto, setHasPhoto] = useState(true);
  return (
    <figure className="listing" data-photo={hasPhoto || undefined}>
      {hasPhoto && (
        <img
          src={example.photo}
          alt=""
          width={592}
          height={592}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setHasPhoto(false)}
        />
      )}
      <figcaption>
        <span className="sr">An example from {store}’s sale page: </span>
        <b>{example.name}</b>
        <span>{example.kind}</span>
        <b className="price">{example.price}</b>
        <strong>
          <mark>{example.label}</mark>
        </strong>
      </figcaption>
    </figure>
  );
}
