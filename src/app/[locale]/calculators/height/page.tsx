import * as React from 'react';

import { DEFAULT_LOCALE } from '@/i18n/config';
import { T } from '@/i18n/components';
import { localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, FormulaList, PageSection, calculatorMetadata } from '@/components/calculators/calculator-page';
import { HeightCalculator } from '@/components/calculators/height-calculator';
import {
  AverageHeights,
  CM_TO_FEET_FAQ,
  CmWorking,
  FEET_TO_CM_FAQ,
  FeetWorking,
  HeightTable,
  cmRow,
  feetRow,
} from '@/components/calculators/height-sections';
import { CM_HEIGHTS, FEET_HEIGHTS, HEIGHT_FORMULAS, IN_PER_FT } from '@/lib/calculators/height';
import { CDC_ANTHROPOMETRIC_2021_2023, NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

export const generateMetadata = calculatorMetadata('height', {
  title: msg('Height Converter: Feet and Inches to cm (and cm to Feet)'),
  description: msg(
    'Convert a height in feet and inches to centimeters, or centimeters to feet and inches, and see how it compares with US adults. With tables from 4 ft 6 in to 7 ft and 140 to 215 cm.',
  ),
});

const FEET_ROWS = FEET_HEIGHTS.map(({ feet, inches }) => feetRow(feet * IN_PER_FT + inches));
const CM_ROWS = CM_HEIGHTS.map((cm) => cmRow(cm));

export default async function HeightPage({ params }: { params: Promise<{ locale: string }> }) {
  // English pages start in feet and inches, the others in centimetres.
  const locale = await localeParam(params);
  return (
    <CalculatorPage
      slug="height"
      intro={
        <p>
          <T>Type a height in feet and inches, or in centimeters, to see it in the other units and how it compares with the heights of US adults.</T>
        </p>
      }
      calculator={<HeightCalculator initial={locale === DEFAULT_LOCALE ? { feet: 5, inches: 9 } : { cm: 175 }} />}
      faq={[
        FEET_TO_CM_FAQ,
        CM_TO_FEET_FAQ,
        {
          question: <T>How many centimeters are in a foot?</T>,
          answer: (
            <p>
              <T>A foot is 12 inches and an inch is exactly 2.54 cm, so a foot is exactly 30.48 cm.</T>
            </p>
          ),
        },
        { question: <T>What is the average height of US adults?</T>, answer: <AverageHeights /> },
      ]}
      sources={[NIST_HB44_APPENDIX_C, CDC_ANTHROPOMETRIC_2021_2023]}
    >
      <CalculatorSection id="height-formula" title={msg('Formula')}>
        <FormulaList
          items={[
            { label: msg('Feet and inches to centimeters'), formula: HEIGHT_FORMULAS.toCm },
            { label: msg('Centimeters to feet and inches'), formula: HEIGHT_FORMULAS.toFeet },
          ]}
        />
        <p>
          <T>
            An inch is exactly 2.54 cm and a foot is 12 inches. From centimeters, the whole number of feet is the inches divided by 12, rounded
            down, and the inches are what is left over.
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="height-example" title={msg('Worked example')}>
        <p>
          <T>5 feet 9 inches in centimeters:</T>
        </p>
        <FeetWorking feet={5} inches={9} />
        <p>
          <T>180 cm in feet and inches:</T>
        </p>
        <CmWorking cm={180} />
      </CalculatorSection>

      <PageSection id="height-tables" title={msg('Height tables')}>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <HeightTable rows={FEET_ROWS} first="height" />
          <HeightTable rows={CM_ROWS} first="cm" />
        </div>
      </PageSection>
    </CalculatorPage>
  );
}
