'use client';

import * as React from 'react';
import { RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { OHMS_LAW_QUANTITIES, solveOhmsLaw, type OhmsLawQuantity } from '@/lib/calculators/electrical';
import { formatWithPrefix } from '@/lib/calculators/format';
import { CALCULATOR_CARD_CLASS, NumberField, ResultPanel, ResultRows, useLinkedFields } from './calculator-ui';
import { Formula } from './formula';

const PLACEHOLDERS: Record<OhmsLawQuantity, string> = {
  voltage: 'e.g. 12',
  current: 'e.g. 500m',
  resistance: 'e.g. 4.7k',
  power: 'e.g. 6',
};
const UNITS = Object.fromEntries(OHMS_LAW_QUANTITIES.map(({ key, unit }) => [key, unit])) as Record<OhmsLawQuantity, string>;
const NAMES = Object.fromEntries(OHMS_LAW_QUANTITIES.map(({ key, name }) => [key, name.toLowerCase()])) as Record<
  OhmsLawQuantity,
  string
>;

export function OhmsLawCalculator() {
  const linked = useLinkedFields(UNITS, { voltage: '12', current: '2' });
  const result = solveOhmsLaw(linked.values);
  const calculatedFrom = result.ok ? `Calculated from ${result.known.map((key) => NAMES[key]).join(' and ')}` : undefined;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="grid gap-4 sm:grid-cols-2">
        {OHMS_LAW_QUANTITIES.map(({ key, name, symbol, unit }) => (
          <NumberField
            key={key}
            id={`ohm-${key}`}
            label={`${name} (${symbol})`}
            unit={unit}
            field={linked.field(key, result.ok ? formatWithPrefix(result.values[key], unit) : '')}
            calculated={linked.isCalculated(key) ? calculatedFrom : undefined}
            placeholder={PLACEHOLDERS[key]}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Prefixes work: 4.7k or 4k7 is 4,700, 500m is 0.5, 2.2M is 2,200,000.</p>
        <Button type="button" variant="outline" size="sm" onClick={linked.clear} className="rounded-full">
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Clear
        </Button>
      </div>

      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <ResultRows
            rows={OHMS_LAW_QUANTITIES.filter(({ key }) => !result.known.includes(key)).map(({ key, name, unit }) => ({
              label: name,
              value: (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-lg font-semibold text-primary-text">{formatWithPrefix(result.values[key], unit)}</span>
                  <Formula>{result.formulas[key]!}</Formula>
                </span>
              ),
            }))}
          />
        )}
      </ResultPanel>
    </div>
  );
}
