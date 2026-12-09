'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useT } from '@/i18n/hooks';
import { isPositive } from '@/lib/calculators/format';
import { M_PER_FT, POOL_SHAPES, poolVolume, volumeIn, type PoolShape } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { PlanDiagram, PoolSectionDiagram } from './shape-diagram';
import { FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

const FIELDS = {
  length: { label: msg('Length'), units: LENGTH_UNITS, initial: { us: '32', metric: '10' } },
  width: { label: msg('Width'), units: LENGTH_UNITS, initial: { us: '16', metric: '5' } },
  diameter: { label: msg('Diameter'), units: LENGTH_UNITS, initial: { us: '24', metric: '7' } },
  shallow: { label: msg('Depth at the shallow end'), units: LENGTH_UNITS, initial: { us: '3.5', metric: '1' } },
  deep: {
    label: msg('Depth at the deep end'),
    units: LENGTH_UNITS,
    initial: { us: '8', metric: '2.5' },
    hint: msg('Leave it empty if the depth is the same throughout.'),
  },
} as const;
const SHAPE_FIELDS: Record<PoolShape, Array<keyof typeof FIELDS>> = {
  rectangle: ['length', 'width'],
  circle: ['diameter'],
  oval: ['length', 'width'],
};

export function PoolVolumeCalculator() {
  const t = useT();
  const fields = useMeasureFields(FIELDS);
  const { amount, area } = useAmount(fields.us);
  const [shape, setShape] = React.useState<PoolShape>('rectangle');
  const result = poolVolume({
    shape,
    length: fields.si('length'),
    width: fields.si('width'),
    diameter: fields.si('diameter'),
    shallow: fields.si('shallow'),
    // Empty means one depth throughout.
    deep: fields.si('deep'),
  });
  const volume = result.ok ? volumeIn(result.volume) : null;
  // The same test poolVolume uses to choose between h and h₁, h₂ in its formula.
  const sloped = isPositive(fields.si('deep'));
  const length = shape === 'circle' ? fields.dim('diameter', 'D') : fields.dim('length', 'L');

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Shape')} options={POOL_SHAPES} value={shape} onChange={setShape} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {[...SHAPE_FIELDS[shape], 'shallow' as const, 'deep' as const].map((name) => (
          <MeasureField key={name} id="pool" name={name} fields={fields} />
        ))}
      </div>
      {shape === 'oval' && (
        <p className="text-xs text-muted-foreground">
          {t('Oval means straight sides with half-circle ends, the shape of oval above-ground pools. The length is the longest distance end to end.')}
        </p>
      )}
      <FeetInchesNote fields={fields} />
      <div className="grid gap-3 sm:grid-cols-2">
        <PlanDiagram shape={shape} length={length} width={fields.dim('width', 'W')} diameter={length} />
        <PoolSectionDiagram length={length} shallow={fields.dim('shallow', sloped ? 'h₁' : 'h')} deep={sloped ? fields.dim('deep', 'h₂') : null} />
      </div>
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && volume && (
          <>
            <ResultHeadline
              label={msg('Water in the pool')}
              value={fields.us ? `${amountText(volume.gallons, 'gal')} (${amountText(volume.liters, 'L')})` : `${amountText(volume.liters, 'L')} (${amountText(volume.gallons, 'gal')})`}
            />
            <ResultRows
              rows={[
                { label: msg('US gallons'), value: amount(volume.gallons, 'gal') },
                { label: msg('Liters'), value: amount(volume.liters, 'L') },
                { label: msg('Cubic meters'), value: amount(volume.m3, 'm³') },
                { label: msg('Cubic feet'), value: amount(volume.ft3, 'ft³') },
                { label: msg('Surface area'), value: area(result.area) },
                { label: msg('Average depth'), value: fields.us ? amount(result.averageDepth / M_PER_FT, 'ft') : amount(result.averageDepth, 'm') },
                { label: msg('Formula'), value: <Formula>{`${result.formula}, ${result.areaFormula}`}</Formula> },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
