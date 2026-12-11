'use client';

import * as React from 'react';
import { RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocale, useNumbers, useT } from '@/i18n/hooks';
import { toDisplayInput, toInputValue } from '@/i18n/numbers';
import type { Refusal } from '@/lib/calculators/electrical';
import { parseCalculatorNumber } from '@/lib/calculators/format';
import { editLinkedField, linkedInputs, readLinkedField, type LinkedFields } from '@/lib/calculators/linked-fields';
import { cn } from '@/lib/utils';

// Form controls shared by the calculators: number fields that accept "1,500" or "4.7k", segmented
// toggles, native selects (which behave best on phones) and the result panel.

export const CALCULATOR_CARD_CLASS = 'space-y-5 rounded-2xl border border-border/60 bg-card px-4 py-5 shadow-sm sm:px-6';

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm';

// A field's text plus what it reads as; `invalid` only once something unreadable has been typed.
// `unit` may be typed after the number ("12 V").
export type NumberFieldState = { text: string; setText: (text: string) => void; value: number | null; invalid: boolean };
export const numberFieldState = (text: string, value: number | null, setText: (text: string) => void): NumberFieldState => ({
  text,
  setText,
  value,
  invalid: text.trim() !== '' && value === null,
});

export function useNumberField(initial: string, options: { allowPrefix?: boolean; unit?: string } = {}): NumberFieldState {
  const [text, setText] = React.useState(initial);
  return numberFieldState(text, parseCalculatorNumber(text, options), setText);
}

// Fields where any two give the rest (lib/calculators/linked-fields): `inputs` and `values` are the
// two the result is worked out from; `field(key, calculatedText)` is a field's state, showing what
// was typed or, for a calculated field, `calculatedText`.
export function useLinkedFields<K extends string>(units: Record<K, string>, initial: Partial<Record<K, string>>) {
  const [state, setState] = React.useState<LinkedFields<K>>(() => ({ order: Object.keys(initial) as K[], texts: initial }));
  const inputs = linkedInputs(state, units);
  const values = Object.fromEntries(inputs.map((key) => [key, readLinkedField(state.texts[key] ?? '', units[key])])) as Partial<
    Record<K, number>
  >;
  const isCalculated = (key: K) => !state.order.includes(key);
  const field = (key: K, calculatedText: string): NumberFieldState => {
    const text = isCalculated(key) ? calculatedText : (state.texts[key] ?? '');
    return numberFieldState(text, readLinkedField(text, units[key]), (next: string) =>
      setState((current) => editLinkedField(current, key, next, units)),
    );
  };
  const clear = () => setState({ order: [], texts: {} });
  return { inputs, values, isCalculated, field, clear };
}

// A message in lower case, for a name in the middle of a sentence.
export function Lower({ text }: { text: string }) {
  const t = useT();
  return <>{t(text).toLowerCase()}</>;
}

export function NumberField({
  id,
  label,
  unit,
  field,
  hint,
  calculated,
  placeholder,
}: {
  id: string;
  label: string;
  unit?: string;
  field: NumberFieldState;
  hint?: React.ReactNode;
  // For a field worked out from the others: what it was worked out from, shown in place of the hint.
  calculated?: React.ReactNode;
  placeholder?: string;
}) {
  const t = useT();
  const numbers = useNumbers();
  const { locale } = useLocale();
  const translated = (text: React.ReactNode) => (typeof text === 'string' ? t(text) : text);
  const note = translated(calculated ?? hint);
  const hintId = note ? `${id}-hint` : undefined;
  // A calculated value is written with its unit ("4.7 kΩ"), and someone may type it ("12 V").
  const showUnit = unit && !field.text.trimEnd().endsWith(unit);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {t(label)}
      </label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={calculated ? numbers.text(field.text) : toDisplayInput(field.text, locale)}
          onChange={(event) => field.setText(toInputValue(event.target.value, locale))}
          placeholder={placeholder === undefined ? undefined : t(placeholder)}
          aria-invalid={field.invalid || undefined}
          aria-describedby={hintId}
          className={cn(
            unit && 'pr-14',
            calculated && 'border-primary/40 bg-primary/5 font-semibold text-primary-text',
            field.invalid && 'border-destructive focus-visible:ring-destructive',
          )}
        />
        {showUnit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {unit}
          </span>
        )}
      </div>
      {field.invalid ? (
        <p className="text-xs text-destructive">{t('Enter a number, such as 1500 or 1.5.')}</p>
      ) : (
        note && (
          <p id={hintId} className={cn('text-xs', calculated ? 'text-primary-text' : 'text-muted-foreground')}>
            {note}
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
  const t = useT();
  return (
    <div className="space-y-1.5">
      {!hideLabel && <span className="block text-sm font-medium text-foreground">{t(label)}</span>}
      <div role="group" aria-label={t(label)} className="inline-flex flex-wrap rounded-lg border border-border/60 bg-background p-0.5">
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
            {typeof option.label === 'string' ? t(option.label) : option.label}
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
  const t = useT();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {t(label)}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)} className={SELECT_CLASS}>
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {t(option.label)}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ClearButton({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onClick}>
      <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
      {t('Clear')}
    </Button>
  );
}

// The answer, or why there isn't one, read out to screen readers as it changes.
/** `empty`: the message shown without an answer, a msg() literal or a refusal with its vars. */
export function ResultPanel({ children, empty }: { children?: React.ReactNode; empty?: string | Refusal }) {
  const t = useT();
  const message = typeof empty === 'string' ? t(empty) : empty && t(empty.message, empty.vars);
  return (
    <div aria-live="polite" className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-4">
      {/* Callers pass `result.ok && (...)`, so no answer arrives as false. */}
      {children || <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}

export function ResultHeadline({ label, value }: { label: string; value: string }) {
  const t = useT();
  const numbers = useNumbers();
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t(label)}</p>
      <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">{numbers.text(value)}</p>
    </div>
  );
}

type ResultRow = { label: string; value: React.ReactNode };

// Rows that don't apply can be passed as false or null.
export function ResultRows({ rows }: { rows: ReadonlyArray<ResultRow | null | false> }) {
  const t = useT();
  return (
    <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
      {rows
        .filter((row): row is ResultRow => Boolean(row))
        .map(({ label, value }) => (
          <React.Fragment key={label}>
            <dt className="text-muted-foreground">{t(label)}</dt>
            <dd className="font-medium text-foreground tabular-nums">{value}</dd>
          </React.Fragment>
        ))}
    </dl>
  );
}
