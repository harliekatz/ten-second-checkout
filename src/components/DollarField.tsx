import { useEffect, useId, useState } from 'react';
import type { Cents } from '@/cart/compareCodes';

export const INVALID_AMOUNT = 'Enter an amount, like 42.50.';

const MAX: Cents = 99_999_00;

const formatCents = (c?: Cents) =>
  c === undefined || Number.isNaN(c) ? '' : c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2);
/** NaN is something typed that isn't an amount, which is different from nothing typed. */
const parseCents = (s: string): Cents | undefined => {
  if (!s.trim()) return undefined;
  const n = Number(s.replace(/[$,\s−-]/g, ''));
  return /\d/.test(s) && Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n * 100), MAX) : NaN;
};

/** Updates as you type. Leaves what you typed alone until you're done. */
export function DollarField({
  label,
  value,
  minus,
  error,
  onChange,
}: {
  label: string;
  value?: Cents;
  minus?: boolean;
  error?: string;
  onChange: (c?: Cents) => void;
}) {
  const id = useId();
  const [text, setText] = useState(formatCents(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused && !Number.isNaN(value)) setText(formatCents(value));
  }, [value, focused]);
  return (
    <div className="dollars" data-bad={!!error}>
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <span aria-hidden="true">{minus ? '−$' : '$'}</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseCents(e.target.value));
          }}
        />
      </div>
      {error && (
        <p id={`${id}-e`} className="err">
          {error}
        </p>
      )}
    </div>
  );
}
