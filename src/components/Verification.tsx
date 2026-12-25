/** What "verified" means, in the same words wherever it's explained. */
export const VERIFIED_MEANS =
  'A code is verified when a shopper or community member confirms it worked at checkout.';

/** Published by SimplyCodes about itself. */
const SCALE = [
  ['607K+', 'checkout tests a month'],
  ['71K+', 'shopper receipts a week'],
  ['648,507', 'stores tracked'],
];

export const Scale = () => (
  <ul className="scale">
    {SCALE.map(([number, label]) => (
      <li key={number}>
        <b>{number}</b>
        {label}
      </li>
    ))}
  </ul>
);
