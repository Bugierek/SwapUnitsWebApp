import * as React from 'react';
import Link from 'next/link';

import { CalculatorPage, CalculatorSection, LINK_CLASS, PageSection, calculatorMetadata } from '@/components/calculators/calculator-page';
import { WireGaugeCalculator } from '@/components/calculators/wire-gauge-calculator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatPlain } from '@/lib/calculators/format';
import { getCalculator } from '@/lib/calculators/registry';
import { NBS_HB100_COPPER, NBS_HB109_ALUMINUM } from '@/lib/calculators/sources';
import {
  AWG_TABLE,
  CONDUCTORS,
  REFERENCE_TEMPERATURE_C,
  awgDimensions,
  awgForArea,
  awgLabel,
  ohmsPer1000Ft,
  resistancePerMeter,
} from '@/lib/calculators/wire';

export const metadata = calculatorMetadata('wire-gauge', {
  title: 'Wire Gauge Calculator: AWG to mm² Chart',
  description:
    'AWG wire sizes in mm, inches, mm² and circular mils, with copper and aluminum resistance per km and per 1,000 ft, and the AWG size nearest a metric cable such as 1.5, 2.5 or 4 mm².',
});

const METRIC_SIZES = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];
const awg10 = awgDimensions('10');
const LARGEST = AWG_TABLE[0];
const SMALLEST = AWG_TABLE[AWG_TABLE.length - 1];

export default function WireGaugePage() {
  return (
    <CalculatorPage
      slug="wire-gauge"
      intro={
        <p>
          American Wire Gage (AWG) sizes in metric and inch units, with the resistance of copper and aluminum wire, and the AWG
          size that matches a metric cable. The chart below lists every size from {awgLabel(LARGEST.gauge)} to {awgLabel(SMALLEST.gauge)}.
        </p>
      }
      calculator={<WireGaugeCalculator />}
      faq={[
        {
          question: 'Why does a bigger gauge number mean a thinner wire?',
          answer: (
            <p>
              The sizes roughly follow the successive steps of drawing wire through dies, and the numbers run with those steps: a
              larger number is a wire drawn further, so a thinner one. AWG 20 is thinner than AWG 10, and the sizes thicker than 0
              are 00, 000 and 0000 (2/0 to 4/0).
            </p>
          ),
        },
        {
          question: 'What is a circular mil?',
          answer: (
            <p>
              A mil is 0.001 in, and a wire&apos;s area in circular mils is its diameter in mils squared: AWG 10 is{' '}
              {formatPlain(awg10.diameterMils)} mils across, so {formatPlain(awg10.circularMils)} circular mils. Large cables
              are sized in kcmil (thousands of circular mils).
            </p>
          ),
        },
        {
          question: 'Is 2.5 mm² the same as 14 AWG?',
          answer: (
            <p>
              Not quite. 2.5 mm² sits between AWG 14 ({formatPlain(awgDimensions('14').areaMm2, 3)} mm²) and AWG 13 (
              {formatPlain(awgDimensions('13').areaMm2, 3)} mm²); the nearest is AWG {awgLabel(awgForArea(2.5).nearest.gauge)}. Where a
              metric cable replaces an AWG one, pick the size with at least the same cross-section.
            </p>
          ),
        },
        {
          question: 'Does AWG apply to stranded wire?',
          answer: (
            <p>
              Yes: a stranded conductor is sized by its total cross-section, so stranded AWG 12 has about the same copper area as
              solid AWG 12, spread over many thinner strands. Its outside diameter is larger.
            </p>
          ),
        },
        {
          question: 'How fast does wire size change between gauges?',
          answer: (
            <p>
              Each gauge is 1.123 times the diameter of the next thinner one, so the area changes by about 26 % per gauge, doubles
              every three gauges, and the diameter doubles every six (AWG 4 is twice AWG 10).
            </p>
          ),
        },
      ]}
      sources={[NBS_HB100_COPPER, NBS_HB109_ALUMINUM]}
    >
      <PageSection id="awg-chart" title="AWG chart">
        <p className="text-sm text-muted-foreground">Solid wire; resistance at {REFERENCE_TEMPERATURE_C} °C.</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>AWG</TableHead>
              <TableHead>Diameter (mm)</TableHead>
              <TableHead>Diameter (in)</TableHead>
              <TableHead>Area (mm²)</TableHead>
              <TableHead>Area (cmil)</TableHead>
              <TableHead>Copper (Ω/km)</TableHead>
              <TableHead>Copper (Ω/1,000 ft)</TableHead>
              <TableHead>Aluminum (Ω/km)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {AWG_TABLE.map((row) => {
              const copper = resistancePerMeter('copper', row.areaMm2);
              return (
                <TableRow key={row.gauge}>
                  <TableCell className="font-medium text-foreground">{awgLabel(row.gauge)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(row.diameterMm)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(row.diameterIn)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(row.areaMm2)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(row.circularMils)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(copper * 1000)}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(ohmsPer1000Ft(copper))}</TableCell>
                  <TableCell className="tabular-nums">{formatPlain(resistancePerMeter('aluminum', row.areaMm2) * 1000)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </PageSection>

      <CalculatorSection id="awg-metric" title="Metric sizes in AWG">
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {METRIC_SIZES.map((size) => {
            const { nearest, atLeast } = awgForArea(size);
            return (
              <li key={size}>
                <span className="font-medium text-foreground">{formatPlain(size)} mm²: </span>
                nearest AWG {awgLabel(nearest.gauge)}
                {atLeast && atLeast.gauge !== nearest.gauge && <>, next size up AWG {awgLabel(atLeast.gauge)}</>}
              </li>
            );
          })}
        </ul>
      </CalculatorSection>

      <CalculatorSection id="awg-how" title="How the sizes are worked out">
        <p>
          AWG is a geometric series fixed by two sizes: No. 0000 is 0.4600 in and No. 36 is 0.0050 in, with 38 sizes between them.
          So each diameter is 92<sup>1/39</sup> = 1.1229322 times the next smaller one, and d = 0.005 in × 92<sup>(36 − n)/39</sup>,
          rounded to a tenth of a mil as the standard requires. Area is π/4 × d²; resistance is the resistivity divided by the area
          ({CONDUCTORS.copper.resistivity20} Ω·mm²/m for annealed copper and {CONDUCTORS.aluminum.resistivity20} Ω·mm²/m for EC-H19
          aluminum at {REFERENCE_TEMPERATURE_C} °C). For the voltage a cable loses,
          use the{' '}
          <Link href={getCalculator('voltage-drop').path} className={LINK_CLASS}>
            voltage drop calculator
          </Link>
          .
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
