import * as React from 'react';

import { DocumentTitle, N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, PageSection, calculatorMetadata } from '@/components/calculators/calculator-page';
import { ResistorColorCalculator } from '@/components/calculators/resistor-color-calculator';
import { ResistorExamples, Swatch } from '@/components/calculators/resistor-examples';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  BAND_COLORS,
  BAND_COLOR_LIST,
  NO_BAND_TOLERANCE_PERCENT,
  STANDARD_VALUES_2_5_PERCENT,
  bandValue,
  describeBand,
  type BandColor,
  type BandRole,
} from '@/lib/calculators/resistor';
import { CSU_COLOR_CODE, IEC_60062 } from '@/lib/calculators/sources';

export const metadata = calculatorMetadata('resistor-color-code', {
  title: 'Resistor Color Code Calculator (3, 4, 5 and 6 Bands)',
  description:
    'Read a resistor’s value from its color bands, or find the colors for a value. 3- to 6-band resistors, tolerance and temperature coefficient, with the full color chart and standard values.',
});

const CHART_COLUMNS: Array<{ role: BandRole; heading: string }> = [
  { role: 'digit', heading: msg('Digit') },
  { role: 'multiplier', heading: msg('Multiplier') },
  { role: 'tolerance', heading: msg('Tolerance') },
  { role: 'tcr', heading: msg('Temp. coefficient') },
];

// The standard's own examples (IEC 60062 figures 1 to 3).
const EXAMPLES: BandColor[][] = [
  ['blue', 'gray', 'red'],
  ['violet', 'green', 'yellow', 'gold'],
  ['red', 'yellow', 'white', 'orange', 'brown'],
];

export default function ResistorColorCodePage() {
  return (
    <CalculatorPage
      slug="resistor-color-code"
      intro={
        <p>
          <DocumentTitle title={msg('Resistor Color Code Calculator (3, 4, 5 and 6 Bands)')} />
          <T vars={{ mode: <em><T>Value to colors</T></em> }}>
            {'Through-hole resistors are marked with colored bands instead of printed numbers. Pick the colors to read the value, or switch to {mode} to find the bands for the resistance you need.'}
          </T>
        </p>
      }
      calculator={<ResistorColorCalculator />}
      faq={[
        {
          question: <T>Which end do I start reading from?</T>,
          answer: (
            <p>
              <T>
                From the band nearest the end of the resistor. The tolerance band is set apart and is wider than the others (at least
                1.5 times, in IEC 60062), so it goes last. Gold and silver are never the first band.
              </T>
            </p>
          ),
        },
        {
          question: <T>What does a resistor with three bands mean?</T>,
          answer: (
            <p>
              <T vars={{ percent: NO_BAND_TOLERANCE_PERCENT }}>
                {'Two digits and a multiplier, with no tolerance band, which means ±{percent} %. Blue, gray, red is 68 × 100 = 6.8 kΩ ±{percent} %.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>What is the sixth band?</T>,
          answer: (
            <p>
              <T>
                The temperature coefficient: how much the resistance changes per kelvin, in parts per million. Brown is 100 ppm/K,
                red 50, yellow 25 and orange 15.
              </T>
            </p>
          ),
        },
        {
          question: <T>What do gold, silver and pink mean as the multiplier?</T>,
          answer: (
            <p>
              <T>
                They are for values below 10 Ω: gold is ×0.1, silver ×0.01 and pink ×0.001, which IEC 60062 added in 2016. Yellow,
                violet, silver, gold is 47 × 0.01 = 0.47 Ω ±5 %.
              </T>
            </p>
          ),
        },
        {
          question: <T>Why can’t I get exactly the value I typed?</T>,
          answer: (
            <p>
              <T>
                Four bands carry two significant digits and five or six bands carry three, so 4,720 Ω is marked as 4.7 kΩ on a 4-band
                resistor. Resistors are also only made in standard values; the calculator shows the nearest one from the 2 % and 5 %
                series.
              </T>
            </p>
          ),
        },
      ]}
      sources={[CSU_COLOR_CODE, IEC_60062]}
    >
      <PageSection id="resistor-chart" title={msg('Resistor color chart')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <T>Color</T>
              </TableHead>
              {CHART_COLUMNS.map(({ heading }) => (
                <TableHead key={heading}>
                  <T text={heading} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {BAND_COLOR_LIST.map((color) => (
              <TableRow key={color}>
                <TableCell className="font-medium text-foreground">
                  <span className="inline-flex items-center gap-2">
                    <Swatch color={color} />
                    <T text={BAND_COLORS[color].name} />
                  </span>
                </TableCell>
                {CHART_COLUMNS.map(({ role }) => (
                  <TableCell key={role} className="tabular-nums">
                    {bandValue(color, role) === undefined ? '—' : <N>{describeBand(color, role)}</N>}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-medium text-foreground">
                <T>No band</T>
              </TableCell>
              {CHART_COLUMNS.map(({ role }) => (
                <TableCell key={role}>{role === 'tolerance' ? <N>{`±${NO_BAND_TOLERANCE_PERCENT} %`}</N> : '—'}</TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </PageSection>

      <CalculatorSection id="resistor-reading" title={msg('How to read the bands')}>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="font-medium text-foreground">
              <T>3 and 4 bands</T>:{' '}
            </span>
            <T>two digits, a multiplier and (on 4-band resistors) the tolerance.</T>
          </li>
          <li>
            <span className="font-medium text-foreground">
              <T>5 and 6 bands</T>:{' '}
            </span>
            <T>three digits, a multiplier, the tolerance and (on 6-band resistors) the temperature coefficient.</T>
          </li>
        </ul>
        <p>
          <T>The examples IEC 60062 draws:</T>
        </p>
        <ResistorExamples examples={EXAMPLES} />
      </CalculatorSection>

      <CalculatorSection id="resistor-standard" title={msg('Standard values for 2 % and 5 % resistors')}>
        <p>
          <T>
            The first two digits of 2 % and 5 % resistors come from these 24 values (the E24 series), in every decade: 4.7 Ω, 47 Ω,
            470 Ω, 4.7 kΩ and so on.
          </T>
        </p>
        <p className="font-mono text-foreground">{STANDARD_VALUES_2_5_PERCENT.join(', ')}</p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
