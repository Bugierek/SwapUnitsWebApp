'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';
import { parseCalculatorNumber } from '@/lib/calculators/format';
import { cn } from '@/lib/utils';

// Form controls shared by the calculators: number fields that accept "1,500" or "4.7k", segmented
// toggles, native selects (which behave best on phones) and the result panel.

export const CALCULATOR_CARD_CLASS = 'space-y-5 rounded-2xl border border-border/60 bg-card px-4 py-5 shadow-sm sm:px-6';

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm';

// A field's text plus what it reads as; `invalid` only once something unreadable has been typed.
// `unit` may be typed after the number ("12 V").
export function useNumberField(initial: string, options: { allowPrefix?: boolean; unit?: string } = {}) {
  const [text, setText] = React.useState(initial);
  const value = parseCalculatorNumber(text, options);
  return { text, setText, value, invalid: text.trim() !== '' && value === null };
}
export type NumberFieldState = ReturnType<typeof useNumberField>;

export function NumberField({
  id,
  label,
  unit,
  field,
  hint,
  placeholder,
}: {
  id: string;
  label: string;
  unit?: React.ReactNode;
  field: NumberFieldState;
  hint?: React.ReactNode;
  placeholder?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={field.text}
          onChange={(event) => field.setText(event.target.value)}
          placeholder={placeholder}
          aria-invalid={field.invalid || undefined}
          aria-describedby={hintId}
          className={cn(unit && 'pr-14', field.invalid && 'border-destructive focus-visible:ring-destructive')}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {field.invalid ? (
        <p className="text-xs text-destructive">Enter a number, such as 1500 or 1.5.</p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

// Segmented buttons. `hideLabel` keeps the label for screen readers only (the unit switches under
// a field, whose label already says what they belong to).
export function Toggle<T extends string | number>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: ReadonlyArray<{ key: T; label: React.ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  hideLabel?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      {!hideLabel && <span className="block text-sm font-medium text-foreground">{label}</span>}
      <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-border/60 bg-background p-0.5">
        {options.map((option) => (
          <button
            key={String(option.key)}
            type="button"
            aria-pressed={value === option.key}
            onClick={() => onChange(option.key)}
            className={cn(
              'h-9 rounded-md px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              value === option.key ? 'bg-primary/10 text-primary-text' : 'text-muted-foreground hover:text-primary-text',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ key: T; label: string }>;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)} className={SELECT_CLASS}>
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// The answer, or why there isn't one, read out to screen readers as it changes.
export function ResultPanel({ children, empty }: { children?: React.ReactNode; empty?: string }) {
  return (
    <div aria-live="polite" className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-4">
      {/* Callers pass `result.ok && (...)`, so no answer arrives as false. */}
      {children || <p className="text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}

export function ResultHeadline({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">{value}</p>
    </div>
  );
}

type ResultRow = { label: string; value: React.ReactNode };

// Rows that don't apply can be passed as false or null.
export function ResultRows({ rows }: { rows: ReadonlyArray<ResultRow | null | false> }) {
  return (
    <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
      {rows
        .filter((row): row is ResultRow => Boolean(row))
        .map(({ label, value }) => (
          <React.Fragment key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium text-foreground tabular-nums">{value}</dd>
          </React.Fragment>
        ))}
    </dl>
  );
}
