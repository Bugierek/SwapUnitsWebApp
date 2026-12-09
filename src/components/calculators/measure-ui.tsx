'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { isPositive } from '@/lib/calculators/format';
import { useLocale, useNumbers, useT } from '@/i18n/hooks';
import {
  FIELD_UNITS,
  M2_PER_FT2,
  MEASURE_SYSTEMS,
  convertFieldText,
  formatAmount,
  parseMeasure,
  type FieldUnit,
  type MeasureSystem,
} from '@/lib/calculators/measure';
import { NumberField, Toggle, numberFieldState } from './calculator-ui';
import type { Dim } from './shape-diagram';

// Fields for the home and building calculators, which take US or metric units. Each field has a
// unit and a starting value per system. Switching systems converts what was typed and gives
// untouched fields the other system's starting value (10 ft becomes 3 m, not 3.048).

type MeasureFieldDef = {
  label: string;
  units: Record<MeasureSystem, FieldUnit>;
  initial: Record<MeasureSystem, string>;
  hint?: string;
};

// English pages start in US units, the others in metric.
const defaultSystem = (locale: string): MeasureSystem => (locale === 'en' ? 'us' : 'metric');

export function useMeasureFields<K extends string>(defs: Record<K, MeasureFieldDef>) {
  const { locale } = useLocale();
  const numbers = useNumbers();
  const keys = Object.keys(defs) as K[];
  const [state, setState] = React.useState(() => {
    const system = defaultSystem(locale);
    return {
      system,
      texts: Object.fromEntries(keys.map((key) => [key, defs[key].initial[system]])) as Record<K, string>,
      edited: [] as K[],
    };
  });
  const { system } = state;
  const unit = (key: K): FieldUnit => defs[key].units[system];

  const setSystem = (next: MeasureSystem) =>
    setState((current) => {
      if (current.system === next) return current;
      const texts = { ...current.texts };
      for (const key of keys) {
        texts[key] = current.edited.includes(key)
          ? convertFieldText(current.texts[key], defs[key].units[current.system], defs[key].units[next])
          : defs[key].initial[next];
      }
      return { system: next, texts, edited: current.edited };
    });

  const field = (key: K) =>
    numberFieldState(state.texts[key], parseMeasure(state.texts[key], unit(key)), (next: string) =>
      setState((current) => ({
        ...current,
        texts: { ...current.texts, [key]: next },
        edited: current.edited.includes(key) ? current.edited : [...current.edited, key],
      })),
    );

  // The value in metres, m², m²/L or kg/m³ (a count or a percentage as typed): null for an empty
  // field, NaN for one that doesn't read as a number, which every calculation refuses.
  const si = (key: K): number | null => {
    const { text, value, invalid } = field(key);
    if (invalid) return Number.NaN;
    return text.trim() === '' || value === null ? null : value * FIELD_UNITS[unit(key)];
  };

  // A field as a diagram size: its value in metres for the proportions, and as typed ("12 ft")
  // for the label; null for both when the field is empty, unreadable or not above zero.
  const dim = (key: K, symbol: string): Dim => {
    const { value } = field(key);
    const ok = isPositive(value);
    return { symbol, size: ok ? value * FIELD_UNITS[unit(key)] : null, text: ok ? numbers.text(amountText(value, unit(key))) : null };
  };

  return { system, us: system === 'us', setSystem, unit, field, si, dim, defs };
}

type MeasureFields<K extends string> = ReturnType<typeof useMeasureFields<K>>;

export function SystemToggle({ fields }: { fields: { system: MeasureSystem; setSystem: (system: MeasureSystem) => void } }) {
  return <Toggle label={msg('Units')} options={MEASURE_SYSTEMS} value={fields.system} onChange={fields.setSystem} />;
}

export function MeasureField<K extends string>({ id, name, fields }: { id: string; name: K; fields: MeasureFields<K> }) {
  const def = fields.defs[name];
  return <NumberField id={`${id}-${name}`} label={def.label} unit={fields.unit(name) || undefined} field={fields.field(name)} hint={def.hint} />;
}

// "120 ft²" in English format, for ResultHeadline (which localizes its value itself).
export const amountText = (value: number, unit: string) => `${formatAmount(value)} ${unit}`;

// Amounts in the page's language for result rows; `area` in ft² or m² by the chosen system.
export function useAmount(us: boolean) {
  const numbers = useNumbers();
  const amount = (value: number, unit: string) => numbers.text(amountText(value, unit));
  const area = (m2: number) => (us ? amount(m2 / M2_PER_FT2, 'ft²') : amount(m2, 'm²'));
  return { amount, area };
}

// Starting values: a 12 × 10 ft room is about 4 × 3 m.
export const LENGTH_UNITS: Record<MeasureSystem, FieldUnit> = { us: 'ft', metric: 'm' };
export const DEPTH_UNITS: Record<MeasureSystem, FieldUnit> = { us: 'in', metric: 'cm' };

// Under the fields in US units: feet fields read feet and inches.
export function FeetInchesNote({ fields }: { fields: { us: boolean } }) {
  const t = useT();
  if (!fields.us) return null;
  return <p className="text-xs text-muted-foreground">{t('Feet and inches work too: 12\' 6" or 12 ft 6 in.')}</p>;
}
