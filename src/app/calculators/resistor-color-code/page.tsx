import * as React from 'react';

import { CalculatorPage, CalculatorSection, PageSection, calculatorMetadata } from '@/components/calculators/calculator-page';
import { ResistorColorCalculator } from '@/components/calculators/resistor-color-calculator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  BAND_COLORS,
  BAND_COLOR_LIST,
  NO_BAND_TOLERANCE_PERCENT,
  STANDARD_VALUES_2_5_PERCENT,
  bandRoles,
  bandValue,
  decodeBands,
  describeBand,
  formatOhms,
  type BandColor,
  type BandCount,
  type BandRole,
} from '@/lib/calculators/resistor';
import { CSU_COLOR_CODE, IEC_60062 } from '@/lib/calculators/sources';

export const metadata = calculatorMetadata('resistor-color-code', {
  title: 'Resistor Color Code Calculator (3, 4, 5 and 6 Bands)',
  description:
    'Read a resistor’s value from its color bands, or find the colors for a value. 3- to 6-band resistors, tolerance and temperature coefficient, with the full color chart and standard values.',
});

const CHART_COLUMNS: Array<{ role: BandRole; heading: string }> = [
  { role: 'digit', heading: 'Digit' },
  { role: 'multiplier', heading: 'Multiplier' },
  { role: 'tolerance', heading: 'Tolerance' },
  { role: 'tcr', heading: 'Temp. coefficient' },
];

// The standard's own examples (IEC 60062 figures 1 to 3).
const EXAMPLES: BandColor[][] = [
  ['blue', 'gray', 'red'],
  ['violet', 'green', 'yellow', 'gold'],
  ['red', 'yellow', 'white', 'orange', 'brown'],
];

// "4 bands: 7, 5, ×10k, ±5 %".
const describeBands = (bands: BandColor[]) => {
  const roles = bandRoles(bands.length as BandCount);
  const parts = bands.map((color, index) => describeBand(color, roles[index]));
  return `${bands.length} bands: ${parts.join(', ')}${roles.includes('tolerance') ? '' : ', no tolerance band'}`;
};

function Swatch({ color }: { color: BandColor }) {
  return (
    <span
      className="inline-block h-4 w-4 shrink-0 rounded-sm border border-black/15 align-middle"
      style={{ backgroundColor: BAND_COLORS[color].swatch }}
      aria-hidden="true"
    />
  );
}

export default function ResistorColorCodePage() {
  return (
    <CalculatorPage
      slug="resistor-color-code"
      intro={
        <p>
          Through-hole resistors are marked with colored bands instead of printed numbers. Pick the colors to read the value, or
          switch to <em>Value to colors</em> to find the bands for the resistance you need.
        </p>
      }
      calculator={<ResistorColorCalculator />}
      faq={[
        {
          question: 'Which end do I start reading from?',
          answer: (
            <p>
              From the band nearest the end of the resistor. The tolerance band is set apart and is wider than the others (at least
              1.5 times, in IEC 60062), so it goes last. Gold and silver are never the first band.
            </p>
          ),
        },
        {
          question: 'What does a resistor with three bands mean?',
          answer: (
            <p>
              Two digits and a multiplier, with no tolerance band, which means ±{NO_BAND_TOLERANCE_PERCENT} %. Blue, gray, red is 68 ×
              100 = 6.8 kΩ ±{NO_BAND_TOLERANCE_PERCENT} %.
            </p>
          ),
        },
        {
          question: 'What is the sixth band?',
          answer: (
            <p>
              The temperature coefficient: how much the resistance changes per kelvin, in parts per million. Brown is 100 ppm/K,
              red 50, yellow 25 and orange 15.
            </p>
          ),
        },
        {
          question: 'What do gold, silver and pink mean as the multiplier?',
          answer: (
            <p>
              They are for values below 10 Ω: gold is ×0.1, silver ×0.01 and pink ×0.001, which IEC 60062 added in 2016. Yellow,
              violet, silver, gold is 47 × 0.01 = 0.47 Ω ±5 %.
            </p>
          ),
        },
        {
          question: 'Why can’t I get exactly the value I typed?',
          answer: (
            <p>
              Four bands carry two significant digits and five or six bands carry three, so 4,720 Ω is marked as 4.7 kΩ on a 4-band
              resistor. Resistors are also only made in standard values; the calculator shows the nearest one from the 2 % and 5 %
              series.
            </p>
          ),
        },
      ]}
      sources={[CSU_COLOR_CODE, IEC_60062]}
    >
      <PageSection id="resistor-chart" title="Resistor color chart">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Color</TableHead>
              {CHART_COLUMNS.map(({ heading }) => (
                <TableHead key={heading}>{heading}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {BAND_COLOR_LIST.map((color) => (
              <TableRow key={color}>
                <TableCell className="font-medium text-foreground">
                  <span className="inline-flex items-center gap-2">
                    <Swatch color={color} />
                    {BAND_COLORS[color].name}
                  </span>
                </TableCell>
                {CHART_COLUMNS.map(({ role }) => (
                  <TableCell key={role} className="tabular-nums">
                    {bandValue(color, role) === undefined ? '—' : describeBand(color, role)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-medium text-foreground">No band</TableCell>
              {CHART_COLUMNS.map(({ role }) => (
                <TableCell key={role}>{role === 'tolerance' ? `±${NO_BAND_TOLERANCE_PERCENT} %` : '—'}</TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </PageSection>

      <CalculatorSection id="resistor-reading" title="How to read the bands">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="font-medium text-foreground">3 and 4 bands: </span>two digits, a multiplier and (on 4-band resistors) the
            tolerance.
          </li>
          <li>
            <span className="font-medium text-foreground">5 and 6 bands: </span>three digits, a multiplier, the tolerance and (on
            6-band resistors) the temperature coefficient.
          </li>
        </ul>
        <p>The examples IEC 60062 draws:</p>
        <ul className="space-y-2">
          {EXAMPLES.map((bands) => {
            const decoded = decodeBands(bands)!;
            return (
              <li key={bands.join('-')} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex gap-1">
                  {bands.map((color, index) => (
                    <Swatch key={index} color={color} />
                  ))}
                </span>
                <span>
                  {bands.map((color) => BAND_COLORS[color].name).join(', ')} ({describeBands(bands)}) ={' '}
                  <span className="font-semibold text-foreground">
                    {formatOhms(decoded.ohms)} ±{decoded.tolerancePercent} %
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </CalculatorSection>

      <CalculatorSection id="resistor-standard" title="Standard values for 2 % and 5 % resistors">
        <p>
          The first two digits of 2 % and 5 % resistors come from these 24 values (the E24 series), in every decade: 4.7 Ω, 47 Ω,
          470 Ω, 4.7 kΩ and so on.
        </p>
        <p className="font-mono text-foreground">{STANDARD_VALUES_2_5_PERCENT.join(', ')}</p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
