import { useEffect, useId, useState } from 'react';
import type { Cents } from '@/cart/compareCodes';

const MAX: Cents = 99_999_00;

const formatCents = (c?: Cents) =>
  c === undefined ? '' : c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2);
const parseCents = (s: string): Cents | undefined => {
  const n = Number(s.replace(/[$,\s−-]/g, ''));
  return s.trim() && Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100), MAX) : undefined;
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
    if (!focused) setText(formatCents(value));
  }, [value, focused]);
  const bad = text.trim() !== '' && parseCents(text) === undefined;
  const message = error ?? (bad && !focused ? 'Enter an amount, like 42.50.' : undefined);
  return (
    <div className="dollars" data-bad={!!message}>
      <label htmlFor={id}>{label}</label>
      <div className="box">
        <span aria-hidden="true">{minus ? '−$' : '$'}</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={text}
          aria-invalid={!!message}
          aria-describedby={message ? `${id}-e` : undefined}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseCents(e.target.value));
          }}
        />
      </div>
      {message && (
        <p id={`${id}-e`} className="err">
          {message}
        </p>
      )}
    </div>
  );
}
