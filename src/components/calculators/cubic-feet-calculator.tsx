'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { CUBIC_SHAPES, solidVolume, volumeIn, type BaseShape } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { SolidDiagram } from './shape-diagram';
import { FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

const FIELDS = {
  length: { label: msg('Length'), units: LENGTH_UNITS, initial: { us: '4', metric: '1.2' } },
  width: { label: msg('Width'), units: LENGTH_UNITS, initial: { us: '3', metric: '1' } },
  diameter: { label: msg('Diameter'), units: LENGTH_UNITS, initial: { us: '2', metric: '0.6' } },
  height: { label: msg('Height'), units: LENGTH_UNITS, initial: { us: '2', metric: '0.6' } },
};
const SHAPE_FIELDS: Record<BaseShape, Array<keyof typeof FIELDS>> = {
  rectangle: ['length', 'width', 'height'],
  circle: ['diameter', 'height'],
};

export function CubicFeetCalculator() {
  const fields = useMeasureFields(FIELDS);
  const { amount } = useAmount(fields.us);
  const [shape, setShape] = React.useState<BaseShape>('rectangle');
  const result = solidVolume(shape, {
    length: fields.si('length'),
    width: fields.si('width'),
    diameter: fields.si('diameter'),
    height: fields.si('height'),
  });
  const volume = result.ok ? volumeIn(result.volume) : null;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Shape')} options={CUBIC_SHAPES} value={shape} onChange={setShape} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {SHAPE_FIELDS[shape].map((name) => (
          <MeasureField key={name} id="cuft" name={name} fields={fields} />
        ))}
      </div>
      <FeetInchesNote fields={fields} />
      <SolidDiagram
        shape={shape}
        length={fields.dim('length', 'L')}
        width={fields.dim('width', 'W')}
        diameter={fields.dim('diameter', 'D')}
        height={fields.dim('height', 'H')}
      />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && volume && (
          <>
            <ResultHeadline label={msg('Volume')} value={fields.us ? amountText(volume.ft3, 'ft³') : amountText(volume.m3, 'm³')} />
            <ResultRows
              rows={[
                { label: msg('Cubic feet'), value: amount(volume.ft3, 'ft³') },
                { label: msg('Cubic yards'), value: amount(volume.yd3, 'yd³') },
                { label: msg('Cubic meters'), value: amount(volume.m3, 'm³') },
                { label: msg('Liters'), value: amount(volume.liters, 'L') },
                { label: msg('US gallons'), value: amount(volume.gallons, 'gal') },
                { label: msg('Formula'), value: <Formula>{result.formula}</Formula> },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
