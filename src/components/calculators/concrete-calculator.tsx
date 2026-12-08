'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers, useT } from '@/i18n/hooks';
import { CONCRETE_BAGS, CONCRETE_SHAPES, KG_PER_LB, concrete, volumeIn, type BaseShape } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { SolidDiagram } from './shape-diagram';
import { DEPTH_UNITS, FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

const FIELDS = {
  length: { label: msg('Length'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  width: { label: msg('Width'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  thickness: { label: msg('Thickness'), units: DEPTH_UNITS, initial: { us: '4', metric: '10' } },
  diameter: { label: msg('Diameter'), units: DEPTH_UNITS, initial: { us: '12', metric: '30' } },
  depth: { label: msg('Depth'), units: DEPTH_UNITS, initial: { us: '36', metric: '90' } },
  count: { label: msg('How many'), units: { us: '', metric: '' }, initial: { us: '1', metric: '1' } },
  overage: {
    label: msg('Extra to order'),
    units: { us: '%', metric: '%' },
    initial: { us: '10', metric: '10' },
    hint: msg('For spills, uneven ground and forms that bulge. The concrete industry advises 4 to 10 % more.'),
  },
} as const;
const SHAPE_FIELDS: Record<BaseShape, Array<keyof typeof FIELDS>> = {
  rectangle: ['length', 'width', 'thickness', 'count', 'overage'],
  circle: ['diameter', 'depth', 'count', 'overage'],
};
const [LARGEST_BAG] = CONCRETE_BAGS;

export function ConcreteCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const fields = useMeasureFields(FIELDS);
  const { amount } = useAmount(fields.us);
  const [shape, setShape] = React.useState<BaseShape>('rectangle');
  // A slab's thickness or a hole's depth: H in both formulas.
  const heightKey = shape === 'rectangle' ? 'thickness' : 'depth';
  const result = concrete({
    shape,
    length: fields.si('length'),
    width: fields.si('width'),
    diameter: fields.si('diameter'),
    depth: fields.si(heightKey),
    count: fields.si('count'),
    overagePercent: fields.si('overage'),
  });
  // English text for the headline, which localizes it; localized for the rows.
  const bothText = (m3: number) => {
    const v = volumeIn(m3);
    return fields.us ? `${amountText(v.yd3, 'yd³')} (${amountText(v.ft3, 'ft³')})` : `${amountText(v.m3, 'm³')} (${amountText(v.yd3, 'yd³')})`;
  };

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Shape')} options={CONCRETE_SHAPES} value={shape} onChange={setShape} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {SHAPE_FIELDS[shape].map((name) => (
          <MeasureField key={name} id="concrete" name={name} fields={fields} />
        ))}
      </div>
      <FeetInchesNote fields={fields} />
      <SolidDiagram
        shape={shape}
        length={fields.dim('length', 'L')}
        width={fields.dim('width', 'W')}
        diameter={fields.dim('diameter', 'D')}
        height={fields.dim(heightKey, 'H')}
        count={fields.si('count')}
      />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={msg('Concrete to order')} value={bothText(result.order)} />
            <ResultRows
              rows={[
                { label: msg('Volume of the pour'), value: numbers.text(bothText(result.volume)) },
                ...result.bags.map((bag) => ({
                  label: t('{weight} bags of mix', { weight: numbers.text(`${bag.lb} lb (${bag.kg} kg)`) }),
                  value: numbers.text(String(bag.count)),
                })),
                {
                  label: msg('Dry mix'),
                  value: `${amount(result.dryMixLb, 'lb')} (${amount(result.dryMixLb * KG_PER_LB, 'kg')})`,
                },
                { label: msg('Formula'), value: <Formula>{result.formula}</Formula> },
              ]}
            />
            <p className="text-xs text-muted-foreground">
              {t('Bag counts use the yield of QUIKRETE Concrete Mix: one {lb} lb bag makes about {ft3} ft³. Other mixes differ, so check the bag.', {
                lb: LARGEST_BAG.lb,
                ft3: numbers.text(LARGEST_BAG.ft3.toFixed(2)),
              })}
            </p>
          </>
        )}
      </ResultPanel>
    </div>
  );
}
