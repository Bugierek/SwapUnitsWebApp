'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';

import { POWER_SYSTEMS, type PowerSystem } from '@/lib/calculators/electrical';
import { formatPlain, formatWithPrefix } from '@/lib/calculators/format';
import {
  AWG_TABLE,
  CONDUCTORS,
  METERS_PER_FOOT,
  REFERENCE_TEMPERATURE_C,
  awgDimensions,
  awgLabel,
  RESISTANCE_PER_LENGTH,
  resistancePerLengthValues,
  temperatureFactor,
  voltageDrop,
  type AwgSize,
  type ConductorMaterial,
} from '@/lib/calculators/wire';
import {
  CALCULATOR_CARD_CLASS,
  NumberField,
  ResultHeadline,
  ResultPanel,
  ResultRows,
  SelectField,
  Toggle,
  useNumberField,
} from './calculator-ui';
import { Formula } from './formula';

const MATERIALS = (Object.keys(CONDUCTORS) as ConductorMaterial[]).map((key) => ({ key, label: CONDUCTORS[key].name }));
const SIZE_MODES = [
  { key: 'awg', label: 'AWG' },
  { key: 'mm2', label: 'mm²' },
] as const;
const METERS_PER_UNIT = { ft: METERS_PER_FOOT, m: 1 } as const;
type LengthUnit = keyof typeof METERS_PER_UNIT;
const LENGTH_UNITS = (Object.keys(METERS_PER_UNIT) as LengthUnit[]).map((key) => ({ key, label: key }));
const AWG_SIZE_TEXTS = AWG_TABLE.map((row) => ({ key: row.gauge, label: `AWG ${awgLabel(row.gauge)} (${formatPlain(row.areaMm2, 3)} mm²)` }));
const MILLI_PREFIXES = ['m', '', 'k'] as const;
const WARM_COPPER_PERCENT = formatPlain((temperatureFactor('copper', 75) - 1) * 100, 2);

export function VoltageDropCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const localizedPerLength = (perMeter: number) => {
    const { perKm, perFt } = resistancePerLengthValues(perMeter);
    return { perKm: numbers.text(perKm), perFt: numbers.text(perFt) };
  };
  const awgOptions = AWG_SIZE_TEXTS.map(({ key, label }) => ({ key, label: numbers.text(label) }));
  const [material, setMaterial] = React.useState<ConductorMaterial>('copper');
  const [sizeMode, setSizeMode] = React.useState<(typeof SIZE_MODES)[number]['key']>('awg');
  const [gauge, setGauge] = React.useState<AwgSize>('12');
  const [lengthUnit, setLengthUnit] = React.useState<LengthUnit>('ft');
  const [system, setSystem] = React.useState<PowerSystem>('ac-single');
  const area = useNumberField('2.5', { unit: 'mm²' });
  const length = useNumberField('100', { unit: lengthUnit });
  const current = useNumberField('15', { unit: 'A' });
  const voltage = useNumberField('120', { unit: 'V' });
  const temperature = useNumberField(String(REFERENCE_TEMPERATURE_C), { unit: '°C' });

  const result = voltageDrop({
    material,
    system,
    areaMm2: sizeMode === 'awg' ? awgDimensions(gauge).areaMm2 : area.value,
    lengthM: length.value === null ? null : length.value * METERS_PER_UNIT[lengthUnit],
    current: current.value,
    voltage: voltage.value,
    // An empty field means the reference temperature; something unreadable gets no answer.
    temperatureC: temperature.invalid ? Number.NaN : temperature.value ?? undefined,
  });

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Conductor')} options={MATERIALS} value={material} onChange={setMaterial} />
        <Toggle label={msg('Circuit')} options={POWER_SYSTEMS} value={system} onChange={setSystem} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          {sizeMode === 'awg' ? (
            <SelectField id="vd-awg" label={msg('Wire size')} value={gauge} onChange={setGauge} options={awgOptions} />
          ) : (
            <NumberField id="vd-area" label={msg('Wire size (cross-section)')} unit="mm²" field={area} />
          )}
          <Toggle label={msg('Size in')} options={SIZE_MODES} value={sizeMode} onChange={setSizeMode} hideLabel />
        </div>
        <div className="space-y-2">
          <NumberField
            id="vd-length"
            label={msg('Cable length (one way)')}
            unit={lengthUnit}
            field={length}
            hint={msg('From the supply to the load, not the length of wire out and back.')}
          />
          <Toggle label={msg('Length unit')} options={LENGTH_UNITS} value={lengthUnit} onChange={setLengthUnit} hideLabel />
        </div>
        <NumberField id="vd-current" label={msg('Load current')} unit="A" field={current} />
        <NumberField id="vd-voltage" label={system === 'ac-three' ? t('Supply voltage (line to line)') : t('Supply voltage')} unit="V" field={voltage} />
        <NumberField
          id="vd-temperature"
          label={msg('Conductor temperature')}
          unit="°C"
          field={temperature}
          hint={t('Resistance is given at {reference} °C. A wire running warm has more: about {percent} % more for copper at 75 °C.', {
            reference: REFERENCE_TEMPERATURE_C,
            percent: numbers.text(WARM_COPPER_PERCENT),
          })}
        />
      </div>

      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={msg('Voltage drop')} value={`${formatPlain(result.drop, 3)} V (${formatPlain(result.percent, 3)} %)`} />
            <ResultRows
              rows={[
                {
                  label: msg('Voltage at the load'),
                  value: t('{load} V of {supply} V', {
                    load: numbers.text(formatPlain(result.loadVoltage)),
                    supply: numbers.text(formatPlain(result.voltage)),
                  }),
                },
                { label: msg('Formula'), value: <Formula>{result.formula}</Formula> },
                {
                  label: msg('Conductor resistance'),
                  value: t(RESISTANCE_PER_LENGTH, localizedPerLength(result.resistancePerM)),
                },
                {
                  label: msg('Resistance in the formula'),
                  value: numbers.text(formatWithPrefix(result.loopResistance, 'Ω', { prefixes: MILLI_PREFIXES })),
                },
                {
                  label: msg('Power lost in the wire'),
                  value: numbers.text(formatWithPrefix(result.powerLoss, 'W', { prefixes: MILLI_PREFIXES })),
                },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
