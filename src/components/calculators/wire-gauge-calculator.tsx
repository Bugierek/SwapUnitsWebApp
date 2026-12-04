'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';

import { formatPlain, isPositive } from '@/lib/calculators/format';
import {
  AWG_TABLE,
  CONDUCTORS,
  REFERENCE_TEMPERATURE_C,
  awgDimensions,
  awgForArea,
  awgLabel,
  RESISTANCE_PER_LENGTH,
  resistancePerLengthValues,
  resistancePerMeter,
  type AwgDimensions,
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

const MODES = [
  { key: 'awg', label: msg('AWG to mm²') },
  { key: 'mm2', label: msg('mm² to AWG') },
] as const;
const AWG_OPTIONS = AWG_TABLE.map((row) => ({ key: row.gauge, label: `AWG ${awgLabel(row.gauge)}` }));
const LARGEST = AWG_TABLE[0];
const MATERIALS = Object.keys(CONDUCTORS) as ConductorMaterial[];

function SizeRows({ row }: { row: AwgDimensions }) {
  const t = useT();
  const numbers = useNumbers();
  return (
    <ResultRows
      rows={[
        {
          label: msg('Diameter'),
          value: t('{mm} mm ({inches} in, {mils} mil)', {
            mm: numbers.text(formatPlain(row.diameterMm)),
            inches: numbers.text(formatPlain(row.diameterIn)),
            mils: numbers.text(formatPlain(row.diameterMils)),
          }),
        },
        {
          label: msg('Cross-section'),
          value: t('{area} mm² ({cmil} circular mils)', {
            area: numbers.text(formatPlain(row.areaMm2)),
            cmil: numbers.text(formatPlain(row.circularMils)),
          }),
        },
        ...MATERIALS.map((material) => {
          const { perKm, perFt } = resistancePerLengthValues(resistancePerMeter(material, row.areaMm2));
          return {
            label: t('{material} at {temperature} °C', { material: t(CONDUCTORS[material].name), temperature: REFERENCE_TEMPERATURE_C }),
            value: t(RESISTANCE_PER_LENGTH, { perKm: numbers.text(perKm), perFt: numbers.text(perFt) }),
          };
        }),
      ]}
    />
  );
}

// How the nearest AWG size compares with the metric one, and the next size up when it's smaller.
function MatchNote({ nearest, atLeast }: ReturnType<typeof awgForArea>) {
  const t = useT();
  const numbers = useNumbers();
  const text = (value: number) => numbers.text(formatPlain(value));
  if (atLeast === null) {
    return <>{t('Larger than AWG 4/0 ({area} mm²); bigger cables are sized in kcmil.', { area: text(LARGEST.areaMm2) })}</>;
  }
  if (atLeast.gauge === nearest.gauge) {
    return <>{t('AWG {gauge} is at least as large ({area} mm²).', { gauge: awgLabel(nearest.gauge), area: text(nearest.areaMm2) })}</>;
  }
  return (
    <>
      {t('AWG {gauge} is a little smaller ({area} mm²); the next size up is AWG {next} ({nextArea} mm²).', {
        gauge: awgLabel(nearest.gauge),
        area: text(nearest.areaMm2),
        next: awgLabel(atLeast.gauge),
        nextArea: text(atLeast.areaMm2),
      })}
    </>
  );
}

export function WireGaugeCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const [mode, setMode] = React.useState<(typeof MODES)[number]['key']>('awg');
  const [gauge, setGauge] = React.useState<AwgSize>('12');
  const area = useNumberField('2.5', { unit: 'mm²' });

  const row = awgDimensions(gauge);
  const match = isPositive(area.value) ? awgForArea(area.value) : null;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label={msg('Convert')} options={MODES} value={mode} onChange={setMode} />
      {mode === 'awg' ? (
        <>
          <div className="sm:w-1/2">
            <SelectField id="wg-awg" label={msg('Wire gauge')} value={gauge} onChange={setGauge} options={AWG_OPTIONS} />
          </div>
          <ResultPanel>
            <ResultHeadline label={`AWG ${awgLabel(gauge)}`} value={`${formatPlain(row.areaMm2)} mm²`} />
            <SizeRows row={row} />
          </ResultPanel>
        </>
      ) : (
        <>
          <div className="sm:w-1/2">
            <NumberField id="wg-area" label={msg('Metric wire size')} unit="mm²" field={area} />
          </div>
          <ResultPanel empty={msg('Enter a cross-section in mm², such as 2.5.')}>
            {match && (
              <>
                <ResultHeadline label={t('Nearest to {area} mm²', { area: numbers.text(formatPlain(area.value as number)) })} value={`AWG ${awgLabel(match.nearest.gauge)}`} />
                <p className="text-sm text-muted-foreground">
                  <MatchNote {...match} />
                </p>
                <SizeRows row={match.nearest} />
              </>
            )}
          </ResultPanel>
        </>
      )}
    </div>
  );
}
