'use client';

import * as React from 'react';

import { formatPlain } from '@/lib/calculators/format';
import {
  BAND_COLORS,
  BAND_COUNTS,
  bandRoles,
  colorsForRole,
  decodeBands,
  describeBand,
  encodeResistance,
  formatOhms,
  isSameResistance,
  nearestStandardValue,
  NO_BAND_TOLERANCE_PERCENT,
  significantDigits,
  type BandColor,
  type BandCount,
  type BandRole,
} from '@/lib/calculators/resistor';
import { cn } from '@/lib/utils';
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
  { key: 'read', label: 'Colors to value' },
  { key: 'write', label: 'Value to colors' },
] as const;
const COUNT_OPTIONS = BAND_COUNTS.map((count) => ({ key: count, label: `${count} bands` }));

const ROLE_LABEL: Record<BandRole, string> = {
  digit: 'digit',
  multiplier: 'multiplier',
  tolerance: 'tolerance',
  tcr: 'temperature coefficient',
};

const bandOptions = (role: BandRole) =>
  colorsForRole(role).map((color) => ({ key: color, label: `${describeBand(color, role)} (${BAND_COLORS[color].name.toLowerCase()})` }));
const TOLERANCE_OPTIONS = bandOptions('tolerance');
const TCR_OPTIONS = bandOptions('tcr');

const DEFAULT_BANDS: Record<BandCount, BandColor[]> = {
  3: ['yellow', 'violet', 'red'],
  4: ['yellow', 'violet', 'red', 'gold'],
  5: ['yellow', 'violet', 'black', 'brown', 'brown'],
  6: ['yellow', 'violet', 'black', 'brown', 'brown', 'red'],
};

// The resistor as drawn on the page: the tolerance band wider and set apart, as IEC 60062 asks.
function ResistorDrawing({ colors }: { colors: BandColor[] }) {
  const roles = bandRoles(colors.length as BandCount);
  return (
    <div className="flex items-center justify-center py-2" aria-hidden="true">
      <span className="h-1 w-8 rounded-full bg-muted-foreground/60 sm:w-14" />
      <span className="flex h-14 items-stretch gap-2 rounded-full border border-black/10 bg-[#e6cf9f] px-5 sm:gap-3 sm:px-7">
        {colors.map((color, index) => (
          <span
            key={index}
            className={cn('border-x border-black/10', roles[index] === 'tolerance' ? 'ml-3 w-5 sm:ml-5 sm:w-6' : 'w-3.5 sm:w-4')}
            style={{ backgroundColor: BAND_COLORS[color].swatch }}
          />
        ))}
      </span>
      <span className="h-1 w-8 rounded-full bg-muted-foreground/60 sm:w-14" />
    </div>
  );
}

function BandPicker({
  index,
  role,
  value,
  onChange,
}: {
  index: number;
  role: BandRole;
  value: BandColor;
  onChange: (color: BandColor) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-foreground">
        Band {index + 1}{' '}
        <span className="font-normal text-muted-foreground">
          ({ROLE_LABEL[role]}): {BAND_COLORS[value].name}, {describeBand(value, role)}
        </span>
      </p>
      <div role="group" aria-label={`Band ${index + 1}: ${ROLE_LABEL[role]}`} className="flex flex-wrap gap-1.5">
        {colorsForRole(role).map((color) => {
          const info = BAND_COLORS[color];
          const meaning = describeBand(color, role);
          return (
            <button
              key={color}
              type="button"
              aria-pressed={color === value}
              aria-label={`${info.name}, ${meaning}`}
              title={`${info.name}: ${meaning}`}
              onClick={() => onChange(color)}
              className={cn(
                'flex h-9 min-w-9 items-center justify-center rounded-md border px-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                color === value ? 'border-foreground ring-2 ring-primary ring-offset-1 ring-offset-background' : 'border-black/15 hover:scale-105',
              )}
              style={{ backgroundColor: info.swatch, color: info.darkText ? '#111' : '#fff' }}
            >
              {meaning}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ColorsToValue() {
  const [colors, setColors] = React.useState<BandColor[]>(DEFAULT_BANDS[4]);
  const count = colors.length as BandCount;
  const decoded = decodeBands(colors);

  return (
    <div className="space-y-5">
      <Toggle label="Number of bands" options={COUNT_OPTIONS} value={count} onChange={(next) => setColors(DEFAULT_BANDS[next])} />
      <ResistorDrawing colors={colors} />
      <div className="space-y-4">
        {bandRoles(count).map((role, index) => (
          <BandPicker
            key={`${count}-${index}`}
            index={index}
            role={role}
            value={colors[index]}
            onChange={(color) => setColors((current) => current.map((existing, at) => (at === index ? color : existing)))}
          />
        ))}
      </div>
      <ResultPanel empty="Pick a color for every band.">
        {decoded && (
          <>
            <ResultHeadline label="Resistance" value={`${formatOhms(decoded.ohms)} ±${decoded.tolerancePercent} %`} />
            <ResultRows
              rows={[
                { label: 'In ohms', value: `${formatPlain(decoded.ohms, 6)} Ω` },
                { label: 'Range', value: `${formatOhms(decoded.minOhms)} to ${formatOhms(decoded.maxOhms)}` },
                count === 3 && { label: 'Tolerance', value: `±${NO_BAND_TOLERANCE_PERCENT} % (no tolerance band)` },
                decoded.tcrPpm !== null && { label: 'Temperature coefficient', value: `${decoded.tcrPpm} ppm/K` },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}

function ValueToColors() {
  const [count, setCount] = React.useState<BandCount>(4);
  const [tolerance, setTolerance] = React.useState<BandColor>('gold');
  const [tcr, setTcr] = React.useState<BandColor>('brown');
  const value = useNumberField('4.7k', { allowPrefix: true, unit: 'Ω' });

  const encoded = encodeResistance(value.value, count, { tolerance, tcr });
  const standard = value.value === null ? null : nearestStandardValue(value.value);

  return (
    <div className="space-y-5">
      <Toggle label="Number of bands" options={COUNT_OPTIONS} value={count} onChange={setCount} />
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField id="rc-value" label="Resistance" unit="Ω" field={value} hint="4.7k, 4k7, 220, 1M or 0.47" />
        {count >= 4 && <SelectField id="rc-tolerance" label="Tolerance" value={tolerance} onChange={setTolerance} options={TOLERANCE_OPTIONS} />}
        {count === 6 && <SelectField id="rc-tcr" label="Temperature coefficient" value={tcr} onChange={setTcr} options={TCR_OPTIONS} />}
      </div>
      <ResultPanel empty={encoded.ok ? undefined : encoded.message}>
        {encoded.ok && (
          <>
            <ResistorDrawing colors={encoded.colors} />
            <ResultHeadline label="Bands" value={encoded.colors.map((color) => BAND_COLORS[color].name).join(', ')} />
            <ResultRows
              rows={[
                { label: 'Marked value', value: `${formatOhms(encoded.ohms)}${count === 3 ? ` ±${NO_BAND_TOLERANCE_PERCENT} %` : ''}` },
                !encoded.exact && {
                  label: 'Rounded',
                  value: `${count} bands carry ${significantDigits(count)} significant digits, so ${formatOhms(value.value as number)} is marked as ${formatOhms(encoded.ohms)}.`,
                },
                standard !== null &&
                  !isSameResistance(value.value as number, standard) && {
                    label: 'Nearest standard value',
                    value: `${formatOhms(standard)} (2 % and 5 % series)`,
                  },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}

export function ResistorColorCalculator() {
  const [mode, setMode] = React.useState<(typeof MODES)[number]['key']>('read');
  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label="Mode" options={MODES} value={mode} onChange={setMode} />
      {mode === 'read' ? <ColorsToValue /> : <ValueToColors />}
    </div>
  );
}
