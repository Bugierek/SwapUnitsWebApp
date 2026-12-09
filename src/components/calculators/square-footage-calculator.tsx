'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { SQUARE_FOOTAGE_SHAPES, areaIn, shapeArea } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { PlanDiagram } from './shape-diagram';
import { FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

type Shape = (typeof SQUARE_FOOTAGE_SHAPES)[number]['key'];

const FIELDS = {
  length: { label: msg('Length'), units: LENGTH_UNITS, initial: { us: '12', metric: '4' } },
  width: { label: msg('Width'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  diameter: { label: msg('Diameter'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  base: { label: msg('Base'), units: LENGTH_UNITS, initial: { us: '12', metric: '4' } },
  height: { label: msg('Height (from the base to the opposite corner)'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
};
const SHAPE_FIELDS: Record<Shape, Array<keyof typeof FIELDS>> = {
  rectangle: ['length', 'width'],
  circle: ['diameter'],
  triangle: ['base', 'height'],
};

export function SquareFootageCalculator() {
  const fields = useMeasureFields(FIELDS);
  const { amount } = useAmount(fields.us);
  const [shape, setShape] = React.useState<Shape>('rectangle');
  // A triangle's base and height are its length and width (lib/calculators/measure).
  const [lengthKey, widthKey] = shape === 'triangle' ? (['base', 'height'] as const) : (['length', 'width'] as const);
  const result = shapeArea(shape, { length: fields.si(lengthKey), width: fields.si(widthKey), diameter: fields.si('diameter') });
  const area = result.ok ? areaIn(result.area) : null;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Shape')} options={SQUARE_FOOTAGE_SHAPES} value={shape} onChange={setShape} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {SHAPE_FIELDS[shape].map((name) => (
          <MeasureField key={name} id="sqft" name={name} fields={fields} />
        ))}
      </div>
      <FeetInchesNote fields={fields} />
      <PlanDiagram
        shape={shape}
        length={fields.dim(lengthKey, shape === 'triangle' ? 'B' : 'L')}
        width={fields.dim(widthKey, shape === 'triangle' ? 'H' : 'W')}
        diameter={fields.dim('diameter', 'D')}
      />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && area && (
          <>
            <ResultHeadline label={msg('Area')} value={fields.us ? amountText(area.ft2, 'ft²') : amountText(area.m2, 'm²')} />
            <ResultRows
              rows={[
                { label: msg('Square feet'), value: amount(area.ft2, 'ft²') },
                { label: msg('Square meters'), value: amount(area.m2, 'm²') },
                { label: msg('Square yards'), value: amount(area.yd2, 'yd²') },
                { label: msg('Acres'), value: amount(area.acres, 'acre') },
                { label: msg('Hectares'), value: amount(area.hectares, 'ha') },
                { label: msg('Formula'), value: <Formula>{result.formula}</Formula> },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
