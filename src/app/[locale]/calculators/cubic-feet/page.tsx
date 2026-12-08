import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { CubicFeetCalculator } from '@/components/calculators/cubic-feet-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import {
  FT3_PER_YD3,
  M3_PER_FT3,
  M3_PER_GAL,
  M_PER_FT,
  CUBIC_SHAPES,
  formatAmount,
  solidVolume,
  volumeIn,
} from '@/lib/calculators/measure';
import { NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('cubic-feet', {
  title: msg('Cubic Feet Calculator (ft³ to yd³, m³ and Gallons)'),
  description: msg(
    'Work out the cubic feet of a box, room or cylinder from its length, width and height, with the volume in cubic yards, cubic meters, liters and US gallons.',
  ),
});

const BOX = { lengthFt: 4, widthFt: 3, heightFt: 2 };
const box = volumeIn(
  expectAnswer(solidVolume('rectangle', { length: BOX.lengthFt * M_PER_FT, width: BOX.widthFt * M_PER_FT, height: BOX.heightFt * M_PER_FT })).volume,
);
const gallonsPerFt3 = M3_PER_FT3 / M3_PER_GAL;

export default function CubicFeetPage() {
  return (
    <CalculatorPage
      slug="cubic-feet"
      intro={
        <p>
          <T>
            Enter the length, width and height of a box, a room or a space to fill, or the diameter and height of a cylinder,
            to get its volume in cubic feet, cubic yards, cubic meters, liters and gallons.
          </T>
        </p>
      }
      calculator={<CubicFeetCalculator />}
      faq={[
        {
          question: <T>How do I work out cubic feet from inches?</T>,
          answer: (
            <p>
              <T>
                Multiply the three measurements in inches and divide by 1,728, the number of cubic inches in a cubic foot (12 × 12 ×
                12). A box of 24 × 18 × 12 in is 5,184 in³, which is 3 ft³.
              </T>
            </p>
          ),
        },
        {
          question: <T>How many cubic feet are in a cubic yard?</T>,
          answer: (
            <p>
              <T vars={{ ft3: FT3_PER_YD3 }}>
                {'{ft3}, because a yard is 3 ft and 3 × 3 × 3 = 27. Divide cubic feet by 27 to get cubic yards, the unit soil, mulch and concrete are sold in.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How many gallons are in a cubic foot?</T>,
          answer: (
            <p>
              <T vars={{ gallons: <N>{formatAmount(gallonsPerFt3)}</N>, liters: <N>{formatAmount(M3_PER_FT3 * 1000)}</N> }}>
                {'{gallons} US gallons, or {liters} liters. A US gallon is 231 in³ and a cubic foot 1,728 in³.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="cuft-formula" title={msg('Formula')}>
        <FormulaList items={CUBIC_SHAPES} />
        <p>
          <T>
            L, W and H are the length, width and height and D the cylinder&apos;s diameter, all in feet for cubic feet. The
            calculator converts other units for you.
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="cuft-example" title={msg('Worked example')}>
        <p>
          <T vars={{ length: BOX.lengthFt, width: BOX.widthFt, height: BOX.heightFt }}>{'A box {length} ft long, {width} ft wide and {height} ft high:'}</T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T
              vars={{
                length: BOX.lengthFt,
                width: BOX.widthFt,
                height: BOX.heightFt,
                volume: <span className="font-semibold text-foreground"><N>{formatAmount(box.ft3)}</N> ft³</span>,
              }}
            >
              {'V = {length} ft × {width} ft × {height} ft = {volume}'}
            </T>
          </li>
          <li>
            <T vars={{ yd3: <N>{formatAmount(box.yd3)}</N>, m3: <N>{formatAmount(box.m3)}</N>, gallons: <N>{formatAmount(box.gallons)}</N> }}>
              {'That is {yd3} yd³, {m3} m³ or {gallons} US gallons'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
