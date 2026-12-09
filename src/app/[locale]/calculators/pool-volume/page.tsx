import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, calculatorMetadata } from '@/components/calculators/calculator-page';
import { PoolVolumeCalculator } from '@/components/calculators/pool-volume-calculator';
import { expectAnswer } from '@/lib/calculators/electrical';
import { M3_PER_FT3, POOL_SHAPES, M3_PER_GAL, M_PER_FT, formatAmount, poolVolume, shapeArea, volumeIn } from '@/lib/calculators/measure';
import { NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('pool-volume', {
  title: msg('Pool Volume Calculator (Gallons and Liters)'),
  description: msg(
    'Work out how many gallons or liters of water a rectangular, round or oval swimming pool holds, from its size and the depth at the shallow and deep ends.',
  ),
});

const EXAMPLE = { lengthFt: 32, widthFt: 16, shallowFt: 3.5, deepFt: 8 };
const example = expectAnswer(
  poolVolume({
    shape: 'rectangle',
    length: EXAMPLE.lengthFt * M_PER_FT,
    width: EXAMPLE.widthFt * M_PER_FT,
    shallow: EXAMPLE.shallowFt * M_PER_FT,
    deep: EXAMPLE.deepFt * M_PER_FT,
  }),
);
const volume = volumeIn(example.volume);
const averageDepthFt = example.averageDepth / M_PER_FT;
const gallonsPerFt3 = M3_PER_FT3 / M3_PER_GAL;

// An oval pool 15 × 30 ft against an ellipse of the same size, which the 0.785 rule of thumb assumes.
const OVAL = { lengthFt: 30, widthFt: 15 };
const ovalArea = expectAnswer(shapeArea('oval', { length: OVAL.lengthFt, width: OVAL.widthFt })).area;
const ellipseArea = (Math.PI / 4) * OVAL.lengthFt * OVAL.widthFt;

export default function PoolVolumePage() {
  return (
    <CalculatorPage
      slug="pool-volume"
      intro={
        <p>
          <T>
            Enter the size of a pool and its depth at the shallow and deep ends to see how many gallons or liters of water it
            holds, for filling it, sizing a pump or heater, or dosing chemicals.
          </T>
        </p>
      }
      calculator={<PoolVolumeCalculator />}
      faq={[
        {
          question: <T>How many gallons are in a cubic foot of water?</T>,
          answer: (
            <p>
              <T vars={{ gallons: <N>{formatAmount(gallonsPerFt3)}</N> }}>
                {'{gallons} US gallons: a gallon is 231 in³ and a cubic foot 1,728 in³. Rules of thumb round it to 7.5, which gives a little less than 0.3 % more.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How do I find the average depth?</T>,
          answer: (
            <p>
              <T>
                For a floor that slopes evenly from one end to the other, add the shallow and deep depths and divide by 2. If the pool
                has a flat shallow part and a deep part, work out each part as its own rectangle and add the volumes.
              </T>
            </p>
          ),
        },
        {
          question: <T>Why does an oval pool come out bigger than some charts say?</T>,
          answer: (
            <p>
              <T
                vars={{
                  length: OVAL.lengthFt,
                  width: OVAL.widthFt,
                  oval: <N>{formatAmount(ovalArea)}</N>,
                  ellipse: <N>{formatAmount(ellipseArea)}</N>,
                }}
              >
                {'Charts often multiply length × width by 0.785, which treats the pool as an ellipse. Oval pools have straight sides with round ends, so they hold more: a {length} × {width} ft oval has {oval} ft² of surface, an ellipse of that size {ellipse} ft².'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[NIST_HB44_APPENDIX_C]}
    >
      <CalculatorSection id="pool-formula" title={msg('Formula')}>
        <FormulaList items={[{ formula: example.formula }, ...POOL_SHAPES]} />
        <p>
          <T vars={{ gallons: <N>{formatAmount(gallonsPerFt3)}</N> }}>
            {'A is the surface area and h₁ and h₂ the depths at the shallow and deep ends. L is the length, W the width and D a round pool\'s diameter. In feet the volume comes out in cubic feet; multiply by {gallons} for US gallons, or by 1,000 for liters if you measured in meters.'}
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="pool-example" title={msg('Worked example')}>
        <p>
          <T vars={{ length: EXAMPLE.lengthFt, width: EXAMPLE.widthFt, shallow: <N>{String(EXAMPLE.shallowFt)}</N>, deep: EXAMPLE.deepFt }}>
            {'A {length} × {width} ft pool, {shallow} ft deep at the shallow end and {deep} ft at the deep end:'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T vars={{ shallow: <N>{String(EXAMPLE.shallowFt)}</N>, deep: EXAMPLE.deepFt, depth: <N>{formatAmount(averageDepthFt)}</N> }}>
              {'Average depth = ({shallow} + {deep}) ÷ 2 = {depth} ft'}
            </T>
          </li>
          <li>
            <T vars={{ length: EXAMPLE.lengthFt, width: EXAMPLE.widthFt, depth: <N>{formatAmount(averageDepthFt)}</N>, ft3: <N>{formatAmount(volume.ft3)}</N> }}>
              {'V = {length} × {width} × {depth} = {ft3} ft³'}
            </T>
          </li>
          <li>
            <T
              vars={{
                ft3: <N>{formatAmount(volume.ft3)}</N>,
                factor: <N>{formatAmount(gallonsPerFt3)}</N>,
                gallons: <span className="font-semibold text-foreground"><N>{formatAmount(volume.gallons)}</N> gal</span>,
                liters: <N>{formatAmount(volume.liters)}</N>,
              }}
            >
              {'{ft3} ft³ × {factor} = {gallons} ({liters} L)'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
