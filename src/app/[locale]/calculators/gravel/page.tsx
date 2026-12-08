import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { GravelCalculator } from '@/components/calculators/gravel-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import {
  AREA_FORMULAS,
  GRAVEL_MATERIALS,
  KG_PER_LB,
  LB_PER_SHORT_TON,
  M_PER_FT,
  M_PER_IN,
  areaIn,
  formatAmount,
  gravel,
  volumeIn,
} from '@/lib/calculators/measure';
import { LACPW_VOLUME_TO_WEIGHT, NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('gravel', {
  title: msg('Gravel Calculator (Cubic Yards and Tons)'),
  description: msg(
    'Work out how much gravel, stone or soil you need for a driveway, path or bed: cubic yards, cubic meters and tons from the area and the depth.',
  ),
});

const [stone] = GRAVEL_MATERIALS;
const stoneKgPerM3 = stone.kgPerM3;
const tonsPerYard = stone.lbPerYd3 / LB_PER_SHORT_TON;

const EXAMPLE = { lengthFt: 10, widthFt: 10, depthIn: 3 };
const example = expectAnswer(
  gravel({
    shape: 'rectangle',
    length: EXAMPLE.lengthFt * M_PER_FT,
    width: EXAMPLE.widthFt * M_PER_FT,
    depth: EXAMPLE.depthIn * M_PER_IN,
    density: stoneKgPerM3,
  }),
);
const exampleVolume = volumeIn(example.volume);

// What one US ton of stone or gravel covers 2 in deep.
const tonCoverage = areaIn((LB_PER_SHORT_TON * KG_PER_LB) / stoneKgPerM3 / (2 * M_PER_IN));

export default function GravelPage() {
  return (
    <CalculatorPage
      slug="gravel"
      intro={
        <p>
          <T>
            Enter the size of a driveway, a path or a bed and how deep to fill it, to see how many cubic yards or cubic meters
            and how many tons of gravel, stone or soil to order.
          </T>
        </p>
      }
      calculator={<GravelCalculator />}
      faq={[
        {
          question: <T>How many tons are in a cubic yard of gravel?</T>,
          answer: (
            <p>
              <T vars={{ lb: <N>{formatAmount(stone.lbPerYd3)}</N>, tons: <N>{formatAmount(tonsPerYard)}</N>, kg: <N>{formatAmount(stoneKgPerM3)}</N> }}>
                {'About {tons} US tons: Los Angeles County Public Works puts a cubic yard of stone or gravel at {lb} lb, which is {kg} kg per cubic meter. Materials vary, so ask your supplier what theirs weighs.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How much area does a ton of gravel cover?</T>,
          answer: (
            <p>
              <T vars={{ ft2: <N>{formatAmount(tonCoverage.ft2)}</N>, m2: <N>{formatAmount(tonCoverage.m2)}</N> }}>
                {'At 2 in deep, a US ton of stone or gravel covers about {ft2} ft² ({m2} m²). Twice as deep covers half the area.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Why is the depth in inches?</T>,
          answer: (
            <p>
              <T>
                Gravel is spread a few inches deep, so the depth is easier to measure in inches (or centimeters) while the area is in
                feet (or meters). The calculator converts everything before multiplying.
              </T>
            </p>
          ),
        },
      ]}
      sources={[LACPW_VOLUME_TO_WEIGHT, NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="gravel-formula" title={msg('Formula')}>
        <FormulaList
          items={[{ formula: example.formula }, { formula: `${AREA_FORMULAS.rectangle}, ${AREA_FORMULAS.circle}` }, { formula: 'm = V × ρ' }]}
        />
        <p>
          <T>
            A is the area (L × W for a rectangle, π × D² ÷ 4 for a circle), h the depth and ρ what a cubic yard or cubic meter of the
            material weighs.
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {GRAVEL_MATERIALS.map((material) => (
            <li key={material.key}>
              <T text={material.name} />
              {': '}
              <N>{`${formatAmount(material.lbPerYd3)} lb/yd³ (${formatAmount(material.kgPerM3)} kg/m³)`}</N>
            </li>
          ))}
        </ul>
      </CalculatorSection>

      <CalculatorSection id="gravel-example" title={msg('Worked example')}>
        <p>
          <T vars={{ length: EXAMPLE.lengthFt, width: EXAMPLE.widthFt, depth: EXAMPLE.depthIn }}>
            {'A {length} × {width} ft area covered {depth} in deep with stone or gravel:'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T
              vars={{
                length: EXAMPLE.lengthFt,
                width: EXAMPLE.widthFt,
                depth: <N>{formatAmount(EXAMPLE.depthIn / 12)}</N>,
                ft3: <N>{formatAmount(exampleVolume.ft3)}</N>,
                yd3: <span className="font-semibold text-foreground"><N>{formatAmount(exampleVolume.yd3)}</N> yd³</span>,
              }}
            >
              {'V = {length} ft × {width} ft × {depth} ft = {ft3} ft³ = {yd3}'}
            </T>
          </li>
          <li>
            <T
              vars={{
                yd3: <N>{formatAmount(exampleVolume.yd3)}</N>,
                lb: <N>{formatAmount(stone.lbPerYd3)}</N>,
                tons: <span className="font-semibold text-foreground"><N>{formatAmount(example.shortTons)}</N></span>,
                tonnes: <N>{formatAmount(example.tonnes)}</N>,
              }}
            >
              {'m = {yd3} yd³ × {lb} lb/yd³ = {tons} US tons ({tonnes} t)'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
