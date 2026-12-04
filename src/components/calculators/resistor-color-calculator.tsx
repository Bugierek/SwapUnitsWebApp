'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';

import { formatPlain, isPositive } from '@/lib/calculators/format';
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
  NO_MULTIPLIER,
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
  { key: 'read', label: msg('Colors to value') },
  { key: 'write', label: msg('Value to colors') },
] as const;

const ROLE_LABEL: Record<BandRole, string> = {
  digit: msg('digit'),
  multiplier: msg('multiplier'),
  tolerance: msg('tolerance'),
  tcr: msg('temperature coefficient'),
};

// The band counts as toggle options, labelled "4 bands" in the chosen language.
function useCountOptions() {
  const t = useT();
  return BAND_COUNTS.map((count) => ({ key: count, label: t.plural(count, '{count} band', '{count} bands') }));
}

// A color's name in the chosen language, capitalized or lower case.
function useColorName() {
  const t = useT();
  return (color: BandColor, lower = false) => (lower ? t(BAND_COLORS[color].name).toLowerCase() : t(BAND_COLORS[color].name));
}

// "±5 %" or "×1k" with the language's decimal separator.
function useBandMeaning() {
  const numbers = useNumbers();
  return (color: BandColor, role: BandRole) => numbers.text(describeBand(color, role));
}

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
  const t = useT();
  const colorName = useColorName();
  const meaningOf = useBandMeaning();
  const roleLabel = t(ROLE_LABEL[role]);
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-foreground">
        {t('Band {number}', { number: index + 1 })}{' '}
        <span className="font-normal text-muted-foreground">
          {t('({role}): {color}, {meaning}', { role: roleLabel, color: t(BAND_COLORS[value].name), meaning: meaningOf(value, role) })}
        </span>
      </p>
      <div role="group" aria-label={t('Band {number}: {role}', { number: index + 1, role: roleLabel })} className="flex flex-wrap gap-1.5">
        {colorsForRole(role).map((color) => {
          const info = BAND_COLORS[color];
          const meaning = meaningOf(color, role);
          const name = colorName(color);
          return (
            <button
              key={color}
              type="button"
              aria-pressed={color === value}
              aria-label={t('{color}, {meaning}', { color: name, meaning })}
              title={t('{color}: {meaning}', { color: name, meaning })}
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
  const t = useT();
  const numbers = useNumbers();
  const countOptions = useCountOptions();
  const [colors, setColors] = React.useState<BandColor[]>(DEFAULT_BANDS[4]);
  const count = colors.length as BandCount;
  const decoded = decodeBands(colors);

  return (
    <div className="space-y-5">
      <Toggle label={msg('Number of bands')} options={countOptions} value={count} onChange={(next) => setColors(DEFAULT_BANDS[next])} />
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
      <ResultPanel empty={msg('Pick a color for every band.')}>
        {decoded && (
          <>
            <ResultHeadline label={msg('Resistance')} value={`${formatOhms(decoded.ohms)} ±${decoded.tolerancePercent} %`} />
            <ResultRows
              rows={[
                { label: msg('In ohms'), value: numbers.text(`${formatPlain(decoded.ohms, 6)} Ω`) },
                {
                  label: msg('Range'),
                  value: t('{min} to {max}', {
                    min: numbers.text(formatOhms(decoded.minOhms)),
                    max: numbers.text(formatOhms(decoded.maxOhms)),
                  }),
                },
                count === 3 && {
                  label: msg('Tolerance'),
                  value: t('±{percent} % (no tolerance band)', { percent: NO_BAND_TOLERANCE_PERCENT }),
                },
                decoded.tcrPpm !== null && { label: msg('Temperature coefficient'), value: `${decoded.tcrPpm} ppm/K` },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}

function ValueToColors() {
  const t = useT();
  const numbers = useNumbers();
  const countOptions = useCountOptions();
  const colorName = useColorName();
  const meaningOf = useBandMeaning();
  const bandOptions = (role: BandRole) =>
    colorsForRole(role).map((color) => ({ key: color, label: `${meaningOf(color, role)} (${colorName(color, true)})` }));
  const [count, setCount] = React.useState<BandCount>(4);
  const [tolerance, setTolerance] = React.useState<BandColor>('gold');
  const [tcr, setTcr] = React.useState<BandColor>('brown');
  const value = useNumberField('4.7k', { allowPrefix: true, unit: 'Ω' });

  const encoded = encodeResistance(value.value, count, { tolerance, tcr });
  // The refusal for a resistance no multiplier band reaches has numbers in it.
  const noEncoding = encoded.ok
    ? undefined
    : isPositive(value.value)
      ? t(NO_MULTIPLIER, { ohms: numbers.text(formatOhms(value.value)), count })
      : encoded.message;
  const standard = value.value === null ? null : nearestStandardValue(value.value);

  return (
    <div className="space-y-5">
      <Toggle label={msg('Number of bands')} options={countOptions} value={count} onChange={setCount} />
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField id="rc-value" label={msg('Resistance')} unit="Ω" field={value} hint={msg('4.7k, 4k7, 220, 1M or 0.47')} />
        {count >= 4 && (
          <SelectField id="rc-tolerance" label={msg('Tolerance')} value={tolerance} onChange={setTolerance} options={bandOptions('tolerance')} />
        )}
        {count === 6 && (
          <SelectField id="rc-tcr" label={msg('Temperature coefficient')} value={tcr} onChange={setTcr} options={bandOptions('tcr')} />
        )}
      </div>
      <ResultPanel empty={encoded.ok ? undefined : noEncoding}>
        {encoded.ok && (
          <>
            <ResistorDrawing colors={encoded.colors} />
            <ResultHeadline label={msg('Bands')} value={encoded.colors.map((color) => colorName(color)).join(', ')} />
            <ResultRows
              rows={[
                { label: msg('Marked value'), value: numbers.text(`${formatOhms(encoded.ohms)}${count === 3 ? ` ±${NO_BAND_TOLERANCE_PERCENT} %` : ''}`) },
                !encoded.exact && {
                  label: msg('Rounded'),
                  value: t.plural(
                    count,
                    '{count} band carries {digits} significant digits, so {typed} is marked as {marked}.',
                    '{count} bands carry {digits} significant digits, so {typed} is marked as {marked}.',
                    {
                      digits: significantDigits(count),
                      typed: numbers.text(formatOhms(value.value as number)),
                      marked: numbers.text(formatOhms(encoded.ohms)),
                    },
                  ),
                },
                standard !== null &&
                  !isSameResistance(value.value as number, standard) && {
                    label: msg('Nearest standard value'),
                    value: t('{value} (2 % and 5 % series)', { value: numbers.text(formatOhms(standard)) }),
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
      <Toggle label={msg('Mode')} options={MODES} value={mode} onChange={setMode} />
      {mode === 'read' ? <ColorsToValue /> : <ValueToColors />}
    </div>
  );
}
