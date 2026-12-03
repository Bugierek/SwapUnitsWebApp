'use client';

import * as React from 'react';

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
  useNumberField,
} from './calculator-ui';
import { Formula } from './formula';

const POWER_SCALE = { W: 1, kW: 1000 } as const;
type PowerUnit = keyof typeof POWER_SCALE;
const POWER_UNITS = (Object.keys(POWER_SCALE) as PowerUnit[]).map((key) => ({ key, label: key }));

export function WattsAmpsCalculator() {
  const [target, setTarget] = React.useState<PowerTarget>('current');
  const [system, setSystem] = React.useState<PowerSystem>('ac-single');
  const [powerUnit, setPowerUnit] = React.useState<PowerUnit>('W');
  const power = useNumberField('1500', { unit: powerUnit });
  const voltage = useNumberField('120', { unit: 'V' });
  const current = useNumberField('10', { unit: 'A' });
  const powerFactor = useNumberField('1');

  const result = solvePower({
    system,
    target,
    power: power.value === null ? null : power.value * POWER_SCALE[powerUnit],
    voltage: voltage.value,
    current: current.value,
    powerFactor: powerFactor.value,
  });
  const targetInfo = POWER_TARGETS.find((item) => item.key === target)!;
  const voltsLabel = voltageLabel(system);

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label="Find" options={POWER_TARGETS} value={target} onChange={setTarget} />
        <Toggle label="Circuit" options={POWER_SYSTEMS} value={system} onChange={setSystem} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {target !== 'power' && (
          <div className="space-y-2">
            <NumberField id="wa-power" label="Power (real power)" unit={powerUnit} field={power} />
            <Toggle label="Power unit" options={POWER_UNITS} value={powerUnit} onChange={setPowerUnit} hideLabel />
          </div>
        )}
        {target !== 'current' && <NumberField id="wa-current" label="Current" unit="A" field={current} />}
        {target !== 'voltage' && <NumberField id="wa-voltage" label={voltsLabel} unit="V" field={voltage} />}
        {system !== 'dc' && (
          <NumberField
            id="wa-pf"
            label="Power factor"
            field={powerFactor}
            hint="1 for heaters and incandescent lamps; motors are often 0.8 to 0.9."
          />
        )}
      </div>

      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={targetInfo.name} value={formatWithPrefix(result[target], targetInfo.unit)} />
            <ResultRows
              rows={[
                { label: 'Formula', value: <Formula>{result.formula}</Formula> },
                { label: 'Power', value: `${formatPlain(result.power)} W` },
                { label: 'Current', value: `${formatPlain(result.current)} A` },
                { label: voltsLabel, value: `${formatPlain(result.voltage)} V` },
                result.apparentPower !== null && {
                  label: 'Apparent power',
                  value: `${formatWithPrefix(result.apparentPower, 'VA')} (power factor ${formatPlain(result.powerFactor)})`,
                },
              ]}
            />
          </>
        )}
      </ResultPanel>

      {result.ok && target === 'current' && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">{formatWithPrefix(result.power, 'W')} at other voltages</h3>
          <ul className="grid gap-2 sm:grid-cols-4">
            {currentAtOtherVoltages(result).map((row) => (
              <li key={row.voltage} className="rounded-xl border border-border/60 px-3 py-2 text-sm">
                <span className="text-muted-foreground">{row.voltage} V: </span>
                <span className="font-semibold text-foreground tabular-nums">{formatWithPrefix(row.current, 'A')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
