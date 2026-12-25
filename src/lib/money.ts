/** All money is in whole cents. */
export type Cents = number;

/** $16.29, or $16 when there are no cents. */
export const formatMoney = (cents: Cents) => {
  const text = (Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${cents < 0 ? '-$' : '$'}${text}`;
};

/** Cents on every line, the way a cart has them. */
export const formatExact = (cents: Cents) =>
  `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
