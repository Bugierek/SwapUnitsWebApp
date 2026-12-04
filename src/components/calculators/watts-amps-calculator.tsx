'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';

import {
  POWER_SYSTEMS,
  POWER_TARGETS,
  currentAtOtherVoltages,
  solvePower,
  voltageLabel,
  type PowerSystem,
  type PowerTarget,
} from '@/lib/calculators/electrical';
import { formatPlain, formatWithPrefix } from '@/lib/calculators/format';
import {
  CALCULATOR_CARD_CLASS,
  NumberField,
  ResultHeadline,
  ResultPanel,
  ResultRows,
  Toggle,
  useLinkedFields,
  useNumberField,
} from './calculator-ui';
import { Formula } from './formula';

// Power and voltage first: the page is watts to amps.
const FIELD_ORDER: PowerTarget[] = ['power', 'voltage', 'current'];
const NAMES = Object.fromEntries(POWER_TARGETS.map(({ key, name }) => [key, name])) as Record<PowerTarget, string>;
const UNITS = Object.fromEntries(POWER_TARGETS.map(({ key, unit }) => [key, unit])) as Record<PowerTarget, string>;
const HINTS: Partial<Record<PowerTarget, string>> = { power: msg('Kilowatts as 1.5k or 1.5 kW.') };

export function WattsAmpsCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const [system, setSystem] = React.useState<PowerSystem>('ac-single');
  const linked = useLinkedFields(UNITS, { power: '1500', voltage: '120' });
  const powerFactor = useNumberField('1');

  // The field that isn't one of the two inputs.
  const target = FIELD_ORDER.find((key) => !linked.inputs.includes(key))!;
  const result = solvePower({ system, target, ...linked.values, powerFactor: powerFactor.value });
  const label = (key: PowerTarget) => t(key === 'voltage' ? voltageLabel(system) : NAMES[key]);
  const calculatedFrom =
    linked.inputs.length === 2
      ? t('Calculated from {first} and {second}', {
          first: label(linked.inputs[0]).toLowerCase(),
          second: label(linked.inputs[1]).toLowerCase(),
        })
      : '';

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label={msg('Circuit')} options={POWER_SYSTEMS} value={system} onChange={setSystem} />

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELD_ORDER.map((key) => (
          <NumberField
            key={key}
            id={`wa-${key}`}
            label={key === 'power' ? msg('Power (real power)') : label(key)}
            unit={UNITS[key]}
            field={linked.field(key, result.ok ? formatWithPrefix(result[key], UNITS[key]) : '')}
            hint={HINTS[key]}
            calculated={result.ok && linked.isCalculated(key) ? calculatedFrom : undefined}
          />
        ))}
        {system !== 'dc' && (
          <NumberField
            id="wa-pf"
            label={msg('Power factor')}
            field={powerFactor}
            hint={msg('1 for heaters and incandescent lamps; motors are often 0.8 to 0.9.')}
          />
        )}
      </div>

      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={label(target)} value={formatWithPrefix(result[target], UNITS[target])} />
            <ResultRows
              rows={[
                { label: msg('Formula'), value: <Formula>{result.formula}</Formula> },
                result.apparentPower !== null && {
                  label: msg('Apparent power'),
                  value: t('{apparent} (power factor {factor})', {
                    apparent: numbers.text(formatWithPrefix(result.apparentPower, 'VA')),
                    factor: numbers.text(formatPlain(result.powerFactor)),
                  }),
                },
              ]}
            />
          </>
        )}
      </ResultPanel>

      {result.ok && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">
            {t('{power} at other voltages', { power: numbers.text(formatWithPrefix(result.power, 'W')) })}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-4">
            {currentAtOtherVoltages(result).map((row) => (
              <li key={row.voltage} className="rounded-xl border border-border/60 px-3 py-2 text-sm">
                <span className="text-muted-foreground">{numbers.text(String(row.voltage))} V: </span>
                <span className="font-semibold text-foreground tabular-nums">{numbers.text(formatWithPrefix(row.current, 'A'))}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
