'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';
import { formatPlain } from '@/lib/calculators/format';
import { feetInchesFromCm, formatFeetInches, height, IN_PER_FT, type HeightComparison } from '@/lib/calculators/height';
import { roundFeetInches } from '@/lib/feet-inches';
import { carriesInches, parseMeasure } from '@/lib/calculators/measure';
import { FeetInchesNote } from './measure-ui';
import { CALCULATOR_CARD_CLASS, NumberField, ResultHeadline, ResultPanel, ResultRows, numberFieldState } from './calculator-ui';

// Feet and inches or centimetres: whichever was typed last is the input, and the other side shows
// the same height worked out from it.

export type HeightInput = { feet: number; inches: number } | { cm: number };

type Texts = { feet: string; inches: string; cm: string };

// Centimetres to two decimals at most, as the field shows them: 167.64, 180.
const cmText = (cm: number) => String(Number(cm.toFixed(2)));

// The feet field also reads 5' 6" whole, the inches field 6".
const PARSERS: Record<keyof Texts, (text: string) => number | null> = {
  feet: (text) => parseMeasure(text, 'ft'),
  inches: (text) => parseMeasure(text, 'in'),
  cm: (text) => parseMeasure(text, 'cm'),
};

// Null for an empty field, NaN for one that doesn't read as a number (refused).
const readField = (key: keyof Texts, text: string): number | null => (text.trim() === '' ? null : (PARSERS[key](text) ?? Number.NaN));

const metricTexts = (cm: number): Texts => {
  const { feet, inches } = feetInchesFromCm(cm);
  const shown = roundFeetInches(feet, inches);
  return { feet: String(shown.feet), inches: String(shown.inches), cm: cmText(cm) };
};

export function HeightCalculator({ initial }: { initial: HeightInput }) {
  const t = useT();
  const numbers = useNumbers();
  const [state, setState] = React.useState<{ source: 'imperial' | 'metric'; texts: Texts }>(() =>
    'cm' in initial
      ? { source: 'metric', texts: metricTexts(initial.cm) }
      : { source: 'imperial', texts: { feet: String(initial.feet), inches: String(initial.inches), cm: '' } },
  );
  const { source, texts } = state;

  const result =
    source === 'metric'
      ? height({ cm: readField('cm', texts.cm) })
      : height({ feet: readField('feet', texts.feet), inches: readField('inches', texts.inches) });

  // The side that wasn't typed shows the result.
  const shown: Texts =
    source === 'metric'
      ? { ...(result.ok ? metricTexts(result.cm) : { feet: '', inches: '' }), cm: texts.cm }
      : { ...texts, cm: result.ok ? cmText(result.cm) : '' };
  const setText = (key: keyof Texts) => (next: string) =>
    setState((current) => {
      // Typing into a side that showed a result starts from that result.
      const texts = { ...(key === 'cm' || current.source === 'imperial' ? current.texts : shown), [key]: next };
      // 5' 6" typed into the feet field already holds the inches.
      if (key === 'feet' && carriesInches(next)) texts.inches = '';
      return { source: key === 'cm' ? 'metric' : 'imperial', texts };
    });
  const field = (key: keyof Texts) => numberFieldState(shown[key], PARSERS[key](shown[key]), setText(key));
  const fromCm = msg('Worked out from the centimeters');
  const fromFeet = msg('Worked out from the feet and inches');

  const amount = (value: number, unit: string, digits = 4) => numbers.text(`${formatPlain(value, digits)} ${unit}`);
  const comparison = ({ taller, percent }: HeightComparison) =>
    taller ? t('Taller than about {percent} %', { percent }) : t('Shorter than about {percent} %', { percent });

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField id="height-feet" label={msg('Feet')} unit="ft" field={field('feet')} calculated={source === 'metric' ? fromCm : undefined} />
        <NumberField id="height-inches" label={msg('Inches')} unit="in" field={field('inches')} calculated={source === 'metric' ? fromCm : undefined} />
        <NumberField id="height-cm" label={msg('Centimeters')} unit="cm" field={field('cm')} calculated={source === 'imperial' ? fromFeet : undefined} />
      </div>
      <FeetInchesNote fields={{ us: true }} />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline
              label={msg('Height')}
              value={`${formatFeetInches(result.feetAndInches.feet, result.feetAndInches.inches)} = ${formatPlain(result.cm, 5)} cm`}
            />
            <ResultRows
              rows={[
                { label: msg('Centimeters'), value: amount(result.cm, 'cm', 5) },
                { label: msg('Meters'), value: amount(result.cm / 100, 'm', 5) },
                { label: msg('Feet and inches'), value: numbers.text(formatFeetInches(result.feetAndInches.feet, result.feetAndInches.inches)) },
                { label: msg('To the nearest inch'), value: formatFeetInches(result.feetAndInches.rounded.feet, result.feetAndInches.rounded.inches) },
                { label: msg('Inches'), value: amount(result.totalInches, 'in') },
                { label: msg('Feet'), value: amount(result.totalInches / IN_PER_FT, 'ft') },
                { label: msg('Compared with US men'), value: comparison(result.comparison.men) },
                { label: msg('Compared with US women'), value: comparison(result.comparison.women) },
              ]}
            />
            <p className="text-xs text-muted-foreground">{t('Compared with US adults age 20 and older, as measured by the CDC in 2021–2023.')}</p>
          </>
        )}
      </ResultPanel>
    </div>
  );
}
