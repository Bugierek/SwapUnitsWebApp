'use client';

import * as React from 'react';

import { msg } from '@/i18n/translate';
import { useNumbers } from '@/i18n/hooks';
import { paint } from '@/lib/calculators/measure';
import { CALCULATOR_CARD_CLASS, ResultHeadline, ResultPanel, ResultRows, Toggle } from './calculator-ui';
import { Formula } from './formula';
import { RoomDiagram } from './shape-diagram';
import { FeetInchesNote, LENGTH_UNITS, MeasureField, SystemToggle, amountText, useAmount, useMeasureFields } from './measure-ui';

const SURFACES = [
  { key: 'walls', label: msg('Walls') },
  { key: 'ceiling', label: msg('Walls and ceiling') },
] as const;
type Surface = (typeof SURFACES)[number]['key'];

const FIELDS = {
  length: { label: msg('Room length'), units: LENGTH_UNITS, initial: { us: '12', metric: '4' } },
  width: { label: msg('Room width'), units: LENGTH_UNITS, initial: { us: '10', metric: '3' } },
  height: { label: msg('Wall height'), units: LENGTH_UNITS, initial: { us: '8', metric: '2.5' } },
  leaveOut: {
    label: msg('Doors and windows to leave out'),
    units: { us: 'ft²', metric: 'm²' },
    initial: { us: '', metric: '' },
    hint: msg('Their total area: a 3 × 7 ft door is 21 ft², a 0.9 × 2 m door 1.8 m².'),
  },
  coats: { label: msg('Coats'), units: { us: '', metric: '' }, initial: { us: '2', metric: '2' } },
  coverage: {
    label: msg('Coverage of the paint'),
    units: { us: 'ft²/gal', metric: 'm²/L' },
    initial: { us: '350', metric: '8.6' },
    hint: msg('A gallon typically covers 350 to 400 ft² (8.6 to 9.8 m² per liter). The can gives the figure for your paint.'),
  },
} as const;

export function PaintCalculator() {
  const numbers = useNumbers();
  const fields = useMeasureFields(FIELDS);
  const { area } = useAmount(fields.us);
  const [surface, setSurface] = React.useState<Surface>('walls');
  const result = paint({
    length: fields.si('length'),
    width: fields.si('width'),
    height: fields.si('height'),
    includeCeiling: surface === 'ceiling',
    // An empty "leave out" field means nothing to leave out.
    leaveOut: fields.si('leaveOut') ?? 0,
    coats: fields.si('coats'),
    coverage: fields.si('coverage'),
  });

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        <Toggle label={msg('Paint')} options={SURFACES} value={surface} onChange={setSurface} />
        <SystemToggle fields={fields} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <MeasureField id="paint" name="length" fields={fields} />
        <MeasureField id="paint" name="width" fields={fields} />
        <MeasureField id="paint" name="height" fields={fields} />
      </div>
      <FeetInchesNote fields={fields} />
      <div className="grid gap-4 sm:grid-cols-3">
        <MeasureField id="paint" name="leaveOut" fields={fields} />
        <MeasureField id="paint" name="coats" fields={fields} />
        <MeasureField id="paint" name="coverage" fields={fields} />
      </div>
      <RoomDiagram
        length={fields.dim('length', 'L')}
        width={fields.dim('width', 'W')}
        height={fields.dim('height', 'H')}
        ceiling={surface === 'ceiling'}
        door={(fields.si('leaveOut') ?? 0) > 0}
      />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline
              label={msg('Paint needed')}
              value={
                fields.us
                  ? `${amountText(result.gallons, 'gal')} (${amountText(result.liters, 'L')})`
                  : `${amountText(result.liters, 'L')} (${amountText(result.gallons, 'gal')})`
              }
            />
            <ResultRows
              rows={[
                fields.us && {
                  label: msg('To buy'),
                  value: numbers.text(
                    [result.buy.gallons && `${result.buy.gallons} gal`, result.buy.quarts && `${result.buy.quarts} qt`].filter(Boolean).join(' + '),
                  ),
                },
                { label: msg('Area to paint'), value: area(result.area) },
                // Only when it differs from the area to paint.
                result.walls !== result.area && { label: msg('Walls'), value: area(result.walls) },
                result.ceiling > 0 && { label: msg('Ceiling'), value: area(result.ceiling) },
                { label: msg('Formula'), value: <Formula>{`${result.formula}, V = A × N ÷ C`}</Formula> },
              ]}
            />
          </>
        )}
      </ResultPanel>
    </div>
  );
}
