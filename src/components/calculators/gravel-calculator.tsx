'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { GRAVEL_MATERIALS, GRAVEL_SHAPES, gravel, volumeIn, type BaseShape, type GravelMaterial } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, SelectField, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { SolidDiagram } from './shape-diagram';
import { DEPTH_UNITS, FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

const MATERIAL_OPTIONS: ReadonlyArray<{ key: GravelMaterial; label: string }> = [
  ...GRAVEL_MATERIALS.map(({ key, name }) => ({ key, label: name })),
  { key: 'custom', label: msg('Other (enter its weight)') },
];

const FIELDS = {
  length: { label: msg('Length'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  width: { label: msg('Width'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  diameter: { label: msg('Diameter'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  depth: { label: msg('Depth'), units: DEPTH_UNITS, initial: { us: '3', metric: '8' } },
  density: {
    label: msg('Weight per cubic yard or cubic meter'),
    units: { us: 'lb/yd³', metric: 'kg/m³' },
    initial: { us: '', metric: '' },
    hint: msg('Your supplier can tell you what their material weighs.'),
  },
} as const;
const SHAPE_FIELDS: Record<BaseShape, Array<keyof typeof FIELDS>> = {
  rectangle: ['length', 'width', 'depth'],
  circle: ['diameter', 'depth'],
};

export function GravelCalculator() {
  const fields = useMeasureFields(FIELDS);
  const { amount, area } = useAmount(fields.us);
  const [shape, setShape] = React.useState<BaseShape>('rectangle');
  const [material, setMaterial] = React.useState<GravelMaterial>('gravel');
  const result = gravel({
    shape,
    length: fields.si('length'),
    width: fields.si('width'),
    diameter: fields.si('diameter'),
    depth: fields.si('depth'),
    density: GRAVEL_MATERIALS.find((item) => item.key === material)?.kgPerM3 ?? fields.si('density'),
  });
  const volume = result.ok ? volumeIn(result.volume) : null;

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Shape')} options={GRAVEL_SHAPES} value={shape} onChange={setShape} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {SHAPE_FIELDS[shape].map((name) => (
          <MeasureField key={name} id="gravel" name={name} fields={fields} />
        ))}
      </div>
      <FeetInchesNote fields={fields} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="gravel-material" label={msg('Material')} value={material} onChange={setMaterial} options={MATERIAL_OPTIONS} />
        {material === 'custom' && <MeasureField id="gravel" name="density" fields={fields} />}
      </div>
      <SolidDiagram
        shape={shape}
        length={fields.dim('length', 'L')}
        width={fields.dim('width', 'W')}
        diameter={fields.dim('diameter', 'D')}
        height={fields.dim('depth', 'h')}
      />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && volume && (
          <>
            <ResultHeadline
              label={msg('Material needed')}
              value={
                fields.us
                  ? `${amountText(volume.yd3, 'yd³')}, ${amountText(result.shortTons, 'ton (US)')}`
                  : `${amountText(volume.m3, 'm³')}, ${amountText(result.tonnes, 't')}`
              }
            />
            <ResultRows
              rows={[
                { label: msg('Cubic yards'), value: amount(volume.yd3, 'yd³') },
                { label: msg('Cubic meters'), value: amount(volume.m3, 'm³') },
                { label: msg('Cubic feet'), value: amount(volume.ft3, 'ft³') },
                { label: msg('Weight in US tons'), value: amount(result.shortTons, 'ton (US)') },
                { label: msg('Weight in tonnes'), value: amount(result.tonnes, 't') },
                { label: msg('Area covered'), value: area(result.area) },
                { label: msg('Formula'), value: <Formula>{`${result.formula}, ${result.areaFormula}`}</Formula> },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
