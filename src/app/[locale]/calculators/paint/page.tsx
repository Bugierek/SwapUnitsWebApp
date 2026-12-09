import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { PaintCalculator } from '@/components/calculators/paint-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import { FIELD_UNITS, M2_PER_FT2, M_PER_FT, PAINT_COVERAGE_FT2_PER_GAL, formatAmount, paint } from '@/lib/calculators/measure';
import { NIST_HB44_APPENDIX_C, SHERWIN_WILLIAMS_COVERAGE, SHERWIN_WILLIAMS_HOW_MUCH } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('paint', {
  title: msg('Paint Calculator (Gallons or Liters for a Room)'),
  description: msg(
    'Work out how much paint a room needs: the wall and ceiling area less doors and windows, times the coats, divided by what a gallon or liter covers.',
  ),
});

const EXAMPLE = { lengthFt: 12, widthFt: 10, heightFt: 8, doorFt2: 21, coats: 2, coverage: PAINT_COVERAGE_FT2_PER_GAL.min };
const example = expectAnswer(
  paint({
    length: EXAMPLE.lengthFt * M_PER_FT,
    width: EXAMPLE.widthFt * M_PER_FT,
    height: EXAMPLE.heightFt * M_PER_FT,
    includeCeiling: false,
    leaveOut: EXAMPLE.doorFt2 * M2_PER_FT2,
    coats: EXAMPLE.coats,
    coverage: EXAMPLE.coverage * FIELD_UNITS['ft²/gal'],
  }),
);
const ft2 = (m2: number) => formatAmount(m2 / M2_PER_FT2);
const metricCoverage = (ft2PerGal: number) => formatAmount(ft2PerGal * FIELD_UNITS['ft²/gal']);

export default function PaintPage() {
  return (
    <CalculatorPage
      slug="paint"
      intro={
        <p>
          <T>
            Enter the size of a room to see how many gallons or liters of paint its walls, and its ceiling if you like, will take,
            leaving out doors and windows.
          </T>
        </p>
      }
      calculator={<PaintCalculator />}
      faq={[
        {
          question: <T>How many square feet does a gallon of paint cover?</T>,
          answer: (
            <p>
              <T
                vars={{
                  min: PAINT_COVERAGE_FT2_PER_GAL.min,
                  max: PAINT_COVERAGE_FT2_PER_GAL.max,
                  metricMin: <N>{metricCoverage(PAINT_COVERAGE_FT2_PER_GAL.min)}</N>,
                  metricMax: <N>{metricCoverage(PAINT_COVERAGE_FT2_PER_GAL.max)}</N>,
                }}
              >
                {'Sherwin-Williams says a gallon typically covers about {min} to {max} ft² ({metricMin} to {metricMax} m² per liter), and a quart about 100 ft². Rough or porous walls take more, so the label on the can is the figure to use.'}
              </T>
            </p>
          ),
        },
        {
          question: <T vars={{ coverage: PAINT_COVERAGE_FT2_PER_GAL.min }}>{'Why does the calculator start at {coverage} ft² per gallon?'}</T>,
          answer: (
            <p>
              <T>
                It is the low end of the usual range, so the estimate leans towards having enough. The figure on a can is
                theoretical: the texture of the wall and the paint left on rollers and brushes are not part of it.
              </T>
            </p>
          ),
        },
        {
          question: <T>Do I need to subtract doors and windows?</T>,
          answer: (
            <p>
              <T>
                For an accurate figure, yes: add up their areas (width × height) and enter the total. A 3 × 7 ft door is 21 ft². Leave
                small windows in if you would rather have paint left over.
              </T>
            </p>
          ),
        },
      ]}
      sources={[SHERWIN_WILLIAMS_COVERAGE, SHERWIN_WILLIAMS_HOW_MUCH, NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="paint-formula" title={msg('Formula')}>
        <FormulaList items={[{ formula: example.formula }, { formula: 'V = A × N ÷ C' }]} />
        <p>
          <T>
            L and W are the room&apos;s length and width and H the wall height, so 2 × (L + W) × H is the area of the four walls. O is
            the area left out for doors and windows, N the number of coats and C what a gallon or liter covers. Add L × W for the
            ceiling.
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="paint-example" title={msg('Worked example')}>
        <p>
          <T
            vars={{
              length: EXAMPLE.lengthFt,
              width: EXAMPLE.widthFt,
              height: EXAMPLE.heightFt,
              door: EXAMPLE.doorFt2,
              coats: EXAMPLE.coats,
              coverage: EXAMPLE.coverage,
            }}
          >
            {'The walls of a {length} × {width} ft room with {height} ft walls and one {door} ft² door, {coats} coats, at {coverage} ft² per gallon:'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T
              vars={{
                length: EXAMPLE.lengthFt,
                width: EXAMPLE.widthFt,
                height: EXAMPLE.heightFt,
                door: EXAMPLE.doorFt2,
                walls: <N>{ft2(example.walls)}</N>,
                area: <N>{ft2(example.area)}</N>,
              }}
            >
              {'A = 2 × ({length} + {width}) × {height} − {door} = {walls} − {door} = {area} ft²'}
            </T>
          </li>
          <li>
            <T
              vars={{
                area: <N>{ft2(example.area)}</N>,
                coats: EXAMPLE.coats,
                coverage: EXAMPLE.coverage,
                gallons: <span className="font-semibold text-foreground"><N>{formatAmount(example.gallons)}</N> gal</span>,
                liters: <N>{formatAmount(example.liters)}</N>,
                buy: example.buy.gallons,
              }}
            >
              {'V = {area} ft² × {coats} ÷ {coverage} = {gallons} ({liters} L): buy {buy} gal'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
