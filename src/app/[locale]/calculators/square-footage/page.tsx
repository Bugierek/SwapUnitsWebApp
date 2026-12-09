import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { SquareFootageCalculator } from '@/components/calculators/square-footage-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import { FT2_PER_ACRE, M2_PER_FT2, M_PER_FT, SQUARE_FOOTAGE_SHAPES, areaIn, formatAmount, shapeArea } from '@/lib/calculators/measure';
import { NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('square-footage', {
  title: msg('Square Footage Calculator (ft², m², yd² and Acres)'),
  description: msg(
    'Find the square footage of a room, floor or yard: the area of a rectangle, circle or triangle in square feet, square meters, square yards and acres, with feet and inches.',
  ),
});

// A 12 ft 6 in × 10 ft room.
const example = areaIn(expectAnswer(shapeArea('rectangle', { length: 12.5 * M_PER_FT, width: 10 * M_PER_FT })).area);
// An L-shaped room: 12 × 10 ft plus 6 × 4 ft.
const lShape = { a: 12 * 10, b: 6 * 4 };

export default function SquareFootagePage() {
  return (
    <CalculatorPage
      slug="square-footage"
      intro={
        <p>
          <T>
            Enter the measurements of a room, a floor or a yard to get its area in square feet, square meters, square yards and
            acres. Feet and inches can be typed together.
          </T>
        </p>
      }
      calculator={<SquareFootageCalculator />}
      faq={[
        {
          question: <T>How do I find the square footage of an L-shaped room?</T>,
          answer: (
            <p>
              <T vars={{ a: lShape.a, b: lShape.b, total: lShape.a + lShape.b }}>
                {'Split it into rectangles, work out each one and add them up. A room made of a 12 × 10 ft part and a 6 × 4 ft part is {a} ft² + {b} ft² = {total} ft².'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How many square feet are in a square meter?</T>,
          answer: (
            <p>
              <T vars={{ ft2: <N>{formatAmount(1 / M2_PER_FT2)}</N>, m2: <N>{String(M2_PER_FT2)}</N> }}>
                {'A square meter is {ft2} ft². A square foot is exactly {m2} m², because a foot is exactly 0.3048 m.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How many square feet are in an acre?</T>,
          answer: (
            <p>
              <T vars={{ ft2: <N>{formatAmount(FT2_PER_ACRE)}</N>, m2: <N>{formatAmount(FT2_PER_ACRE * M2_PER_FT2)}</N> }}>
                {'An acre is {ft2} ft², about {m2} m². A plot of 200 × 217.8 ft is one acre.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="sqft-formula" title={msg('Formula')}>
        <FormulaList items={SQUARE_FOOTAGE_SHAPES} />
        <p>
          <T>
            L is the length and W the width, D a circle&apos;s diameter, B a triangle&apos;s base and H its height, measured from the
            base straight to the opposite corner. Measure in feet for square feet or in meters for square meters; the calculator
            converts inches and centimeters for you.
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="sqft-example" title={msg('Worked example')}>
        <p>
          <T>A room 12 ft 6 in long and 10 ft wide:</T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T>12 ft 6 in = 12.5 ft, because 6 in is half a foot</T>
          </li>
          <li>
            <T vars={{ area: <span className="font-semibold text-foreground"><N>{formatAmount(example.ft2)}</N> ft²</span> }}>
              {'A = 12.5 ft × 10 ft = {area}'}
            </T>
          </li>
          <li>
            <T vars={{ m2: <N>{formatAmount(example.m2)}</N>, yd2: <N>{formatAmount(example.yd2)}</N> }}>
              {'That is {m2} m² or {yd2} yd²'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
