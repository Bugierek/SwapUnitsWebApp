import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { ConcreteCalculator } from '@/components/calculators/concrete-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import {
  CONCRETE_BAGS,
  CONCRETE_SHAPES,
  CONCRETE_OVERAGE_RANGE,
  FT3_PER_YD3,
  M3_PER_FT3,
  M_PER_FT,
  M_PER_IN,
  concrete,
  formatAmount,
  volumeIn,
} from '@/lib/calculators/measure';
import { NIST_HB44_APPENDIX_C, NRMCA_CIP8_YIELD, QUIKRETE_CONCRETE_MIX } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('concrete', {
  title: msg('Concrete Calculator (Cubic Yards, m³ and Bags)'),
  description: msg(
    'Work out how much concrete a slab, footing or post holes need: cubic yards and cubic meters, the extra to order, and how many 40, 60 or 80 lb bags of mix.',
  ),
});

const EXAMPLE = { lengthFt: 10, widthFt: 10, thicknessIn: 4, overage: 10 };
const example = expectAnswer(
  concrete({
    shape: 'rectangle',
    length: EXAMPLE.lengthFt * M_PER_FT,
    width: EXAMPLE.widthFt * M_PER_FT,
    depth: EXAMPLE.thicknessIn * M_PER_IN,
    overagePercent: EXAMPLE.overage,
  }),
);
const pour = volumeIn(example.volume);
const order = volumeIn(example.order);
const [bag80, bag60] = example.bags;
const thicknessFt = EXAMPLE.thicknessIn / 12;
const bagsPerYard = CONCRETE_BAGS.map((bag) => ({ ...bag, perYard: FT3_PER_YD3 / bag.ft3 }));

export default function ConcretePage() {
  return (
    <CalculatorPage
      slug="concrete"
      intro={
        <p>
          <T>
            Enter the size of a slab, a footing or a post hole to see how much concrete to order in cubic yards or cubic meters,
            or how many bags of mix to buy.
          </T>
        </p>
      }
      calculator={<ConcreteCalculator />}
      faq={[
        {
          question: <T>How many bags of concrete make a cubic yard?</T>,
          answer: (
            <p>
              <T
                vars={{
                  ft3: FT3_PER_YD3,
                  bags80: <N>{formatAmount(bagsPerYard[0].perYard)}</N>,
                  bags60: <N>{formatAmount(bagsPerYard[1].perYard)}</N>,
                  bags40: <N>{formatAmount(bagsPerYard[2].perYard)}</N>,
                }}
              >
                {'A cubic yard is {ft3} ft³. At the yields on the QUIKRETE Concrete Mix data sheet that is {bags80} bags of 80 lb, {bags60} bags of 60 lb or {bags40} bags of 40 lb.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How much extra concrete should I order?</T>,
          answer: (
            <p>
              <T vars={{ min: CONCRETE_OVERAGE_RANGE.min, max: CONCRETE_OVERAGE_RANGE.max }}>
                {'The National Ready Mixed Concrete Association advises ordering at least {min} to {max} % more than the volume you work out, for waste, extra thickness, forms that bend and other contingencies. Hardened concrete can also take up about 2 % less room than it did freshly mixed.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Should I buy bags or order ready-mixed concrete?</T>,
          answer: (
            <p>
              <T vars={{ bags: bag80.count }}>
                {'That depends on the size of the job and on what suppliers near you deliver. Bags suit small jobs such as post holes and pads; the 10 × 10 ft slab in the example below already takes {bags} bags of 80 lb, which a truck delivers ready to pour.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[QUIKRETE_CONCRETE_MIX, NRMCA_CIP8_YIELD, NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="concrete-formula" title={msg('Formula')}>
        <FormulaList items={CONCRETE_SHAPES} />
        <p>
          <T vars={{ ft3: FT3_PER_YD3 }}>
            {'L and W are the length and width, H the thickness or depth and D a hole\'s diameter. Put them in feet to get cubic feet, then divide by {ft3} for cubic yards. Add the extra to order, then divide by what one bag makes; the count is rounded up.'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {CONCRETE_BAGS.map((bag) => (
            <li key={bag.lb}>
              <T vars={{ lb: bag.lb, kg: <N>{String(bag.kg)}</N>, ft3: <N>{bag.ft3.toFixed(2)}</N>, liters: <N>{String(bag.liters)}</N> }}>
                {'One {lb} lb ({kg} kg) bag makes about {ft3} ft³ ({liters} L)'}
              </T>
            </li>
          ))}
        </ul>
      </CalculatorSection>

      <CalculatorSection id="concrete-example" title={msg('Worked example')}>
        <p>
          <T vars={{ length: EXAMPLE.lengthFt, width: EXAMPLE.widthFt, thickness: EXAMPLE.thicknessIn, overage: EXAMPLE.overage }}>
            {'A {length} × {width} ft slab, {thickness} in thick, with {overage} % extra:'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T
              vars={{
                length: EXAMPLE.lengthFt,
                width: EXAMPLE.widthFt,
                thickness: <N>{formatAmount(thicknessFt)}</N>,
                ft3: <N>{formatAmount(pour.ft3)}</N>,
                yd3: <N>{formatAmount(pour.yd3)}</N>,
              }}
            >
              {'V = {length} ft × {width} ft × {thickness} ft = {ft3} ft³ = {yd3} yd³'}
            </T>
          </li>
          <li>
            <T
              vars={{
                overage: EXAMPLE.overage,
                yd3: <span className="font-semibold text-foreground"><N>{formatAmount(order.yd3)}</N> yd³</span>,
                m3: <N>{formatAmount(order.m3)}</N>,
              }}
            >
              {'With {overage} % extra: {yd3} ({m3} m³) to order'}
            </T>
          </li>
          <li>
            <T
              vars={{
                ft3: <N>{formatAmount(example.order / M3_PER_FT3)}</N>,
                yield: <N>{bag80.ft3.toFixed(2)}</N>,
                bags80: bag80.count,
                bags60: bag60.count,
              }}
            >
              {'In bags: {ft3} ft³ ÷ {yield} = {bags80} bags of 80 lb, or {bags60} bags of 60 lb'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
