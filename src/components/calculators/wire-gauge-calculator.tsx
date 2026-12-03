'use client';

import * as React from 'react';

import { formatPlain, isPositive } from '@/lib/calculators/format';
import {
  AWG_TABLE,
  CONDUCTORS,
  REFERENCE_TEMPERATURE_C,
  awgDimensions,
  awgForArea,
  awgLabel,
  formatResistancePerLength,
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
  { key: 'awg', label: 'AWG to mm²' },
  { key: 'mm2', label: 'mm² to AWG' },
] as const;
const AWG_OPTIONS = AWG_TABLE.map((row) => ({ key: row.gauge, label: `AWG ${awgLabel(row.gauge)}` }));
const LARGEST = AWG_TABLE[0];
const MATERIALS = Object.keys(CONDUCTORS) as ConductorMaterial[];

function SizeRows({ row }: { row: AwgDimensions }) {
  return (
    <ResultRows
      rows={[
        { label: 'Diameter', value: `${formatPlain(row.diameterMm)} mm (${formatPlain(row.diameterIn)} in, ${formatPlain(row.diameterMils)} mil)` },
        { label: 'Cross-section', value: `${formatPlain(row.areaMm2)} mm² (${formatPlain(row.circularMils)} circular mils)` },
        ...MATERIALS.map((material) => ({
          label: `${CONDUCTORS[material].name} at ${REFERENCE_TEMPERATURE_C} °C`,
          value: formatResistancePerLength(resistancePerMeter(material, row.areaMm2)),
        })),
      ]}
    />
  );
}

// How the nearest AWG size compares with the metric one, and the next size up when it's smaller.
function matchNote({ nearest, atLeast }: ReturnType<typeof awgForArea>): string {
  if (atLeast === null) return `Larger than AWG 4/0 (${formatPlain(LARGEST.areaMm2)} mm²); bigger cables are sized in kcmil.`;
  if (atLeast.gauge === nearest.gauge) return `AWG ${awgLabel(nearest.gauge)} is at least as large (${formatPlain(nearest.areaMm2)} mm²).`;
  return `AWG ${awgLabel(nearest.gauge)} is a little smaller (${formatPlain(nearest.areaMm2)} mm²); the next size up is AWG ${awgLabel(atLeast.gauge)} (${formatPlain(atLeast.areaMm2)} mm²).`;
}

export function WireGaugeCalculator() {
  const [mode, setMode] = React.useState<(typeof MODES)[number]['key']>('awg');
  const [gauge, setGauge] = React.useState<AwgSize>('12');
  const area = useNumberField('2.5', { unit: 'mm²' });

  const row = awgDimensions(gauge);
  const match = isPositive(area.value) ? awgForArea(area.value) : null;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label="Convert" options={MODES} value={mode} onChange={setMode} />
      {mode === 'awg' ? (
        <>
          <div className="sm:w-1/2">
            <SelectField id="wg-awg" label="Wire gauge" value={gauge} onChange={setGauge} options={AWG_OPTIONS} />
          </div>
          <ResultPanel>
            <ResultHeadline label={`AWG ${awgLabel(gauge)}`} value={`${formatPlain(row.areaMm2)} mm²`} />
            <SizeRows row={row} />
          </ResultPanel>
        </>
      ) : (
        <>
          <div className="sm:w-1/2">
            <NumberField id="wg-area" label="Metric wire size" unit="mm²" field={area} />
          </div>
          <ResultPanel empty="Enter a cross-section in mm², such as 2.5.">
            {match && (
              <>
                <ResultHeadline label={`Nearest to ${formatPlain(area.value as number)} mm²`} value={`AWG ${awgLabel(match.nearest.gauge)}`} />
                <p className="text-sm text-muted-foreground">{matchNote(match)}</p>
                <SizeRows row={match.nearest} />
              </>
            )}
          </ResultPanel>
        </>
      )}
    </div>
  );
}
