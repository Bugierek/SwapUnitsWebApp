import * as React from 'react';
import Link from 'next/link';

import { DocumentTitle, N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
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
          <DocumentTitle title={msg('Wire Gauge Calculator: AWG to mm² Chart')} />
          <T vars={{ largest: awgLabel(LARGEST.gauge), smallest: awgLabel(SMALLEST.gauge) }}>
            {'American Wire Gage (AWG) sizes in metric and inch units, with the resistance of copper and aluminum wire, and the AWG size that matches a metric cable. The chart below lists every size from {largest} to {smallest}.'}
          </T>
        </p>
      }
      calculator={<WireGaugeCalculator />}
      faq={[
        {
          question: <T>Why does a bigger gauge number mean a thinner wire?</T>,
          answer: (
            <p>
              <T>
                The sizes roughly follow the successive steps of drawing wire through dies, and the numbers run with those steps: a
                larger number is a wire drawn further, so a thinner one. AWG 20 is thinner than AWG 10, and the sizes thicker than 0
                are 00, 000 and 0000 (2/0 to 4/0).
              </T>
            </p>
          ),
        },
        {
          question: <T>What is a circular mil?</T>,
          answer: (
            <p>
              <T
                vars={{
                  mils: <N>{formatPlain(awg10.diameterMils)}</N>,
                  circular: <N>{formatPlain(awg10.circularMils)}</N>,
                }}
              >
                {'A mil is 0.001 in, and a wire\'s area in circular mils is its diameter in mils squared: AWG 10 is {mils} mils across, so {circular} circular mils. Large cables are sized in kcmil (thousands of circular mils).'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Is 2.5 mm² the same as 14 AWG?</T>,
          answer: (
            <p>
              <T
                vars={{
                  area14: <N>{formatPlain(awgDimensions('14').areaMm2, 3)}</N>,
                  area13: <N>{formatPlain(awgDimensions('13').areaMm2, 3)}</N>,
                  nearest: awgLabel(awgForArea(2.5).nearest.gauge),
                }}
              >
                {'Not quite. 2.5 mm² sits between AWG 14 ({area14} mm²) and AWG 13 ({area13} mm²); the nearest is AWG {nearest}. Where a metric cable replaces an AWG one, pick the size with at least the same cross-section.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Does AWG apply to stranded wire?</T>,
          answer: (
            <p>
              <T>
                Yes: a stranded conductor is sized by its total cross-section, so stranded AWG 12 has about the same copper area as
                solid AWG 12, spread over many thinner strands. Its outside diameter is larger.
              </T>
            </p>
          ),
        },
        {
          question: <T>How fast does wire size change between gauges?</T>,
          answer: (
            <p>
              <T>
                Each gauge is 1.123 times the diameter of the next thinner one, so the area changes by about 26 % per gauge, doubles
                every three gauges, and the diameter doubles every six (AWG 4 is twice AWG 10).
              </T>
            </p>
          ),
        },
      ]}
      sources={[NBS_HB100_COPPER, NBS_HB109_ALUMINUM]}
    >
      <PageSection id="awg-chart" title={msg('AWG chart')}>
        <p className="text-sm text-muted-foreground">
          <T vars={{ reference: REFERENCE_TEMPERATURE_C }}>{'Solid wire; resistance at {reference} °C.'}</T>
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>AWG</TableHead>
              <TableHead>
                <T>Diameter (mm)</T>
              </TableHead>
              <TableHead>
                <T>Diameter (in)</T>
              </TableHead>
              <TableHead>
                <T>Area (mm²)</T>
              </TableHead>
              <TableHead>
                <T>Area (cmil)</T>
              </TableHead>
              <TableHead>
                <T>Copper (Ω/km)</T>
              </TableHead>
              <TableHead>
                <T>Copper (Ω/1,000 ft)</T>
              </TableHead>
              <TableHead>
                <T>Aluminum (Ω/km)</T>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {AWG_TABLE.map((row) => {
              const copper = resistancePerMeter('copper', row.areaMm2);
              return (
                <TableRow key={row.gauge}>
                  <TableCell className="font-medium text-foreground">{awgLabel(row.gauge)}</TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(row.diameterMm)}</N></TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(row.diameterIn)}</N></TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(row.areaMm2)}</N></TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(row.circularMils)}</N></TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(copper * 1000)}</N></TableCell>
                  <TableCell className="tabular-nums"><N>{formatPlain(ohmsPer1000Ft(copper))}</N></TableCell>
                  <TableCell className="tabular-nums">
                    <N>{formatPlain(resistancePerMeter('aluminum', row.areaMm2) * 1000)}</N>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </PageSection>

      <CalculatorSection id="awg-metric" title={msg('Metric sizes in AWG')}>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {METRIC_SIZES.map((size) => {
            const { nearest, atLeast } = awgForArea(size);
            return (
              <li key={size}>
                <span className="font-medium text-foreground">
                  <N>{`${formatPlain(size)} mm²`}</N>:{' '}
                </span>
                <T vars={{ nearest: awgLabel(nearest.gauge) }}>{'nearest AWG {nearest}'}</T>
                {atLeast && atLeast.gauge !== nearest.gauge && (
                  <T vars={{ next: awgLabel(atLeast.gauge) }}>{', next size up AWG {next}'}</T>
                )}
              </li>
            );
          })}
        </ul>
      </CalculatorSection>

      <CalculatorSection id="awg-how" title={msg('How the sizes are worked out')}>
        <p>
          <T
            vars={{
              exponent: <sup>1/39</sup>,
              ratio: <N>1.1229322</N>,
              formulaExponent: <sup>(36 − n)/39</sup>,
              copper: <N>{String(CONDUCTORS.copper.resistivity20)}</N>,
              aluminum: <N>{String(CONDUCTORS.aluminum.resistivity20)}</N>,
              reference: REFERENCE_TEMPERATURE_C,
              link: (
                <Link href={getCalculator('voltage-drop').path} className={LINK_CLASS}>
                  <T text={msg('voltage drop calculator')} />
                </Link>
              ),
            }}
          >
            {'AWG is a geometric series fixed by two sizes: No. 0000 is 0.4600 in and No. 36 is 0.0050 in, with 38 sizes between them. So each diameter is 92{exponent} = {ratio} times the next smaller one, and d = 0.005 in × 92{formulaExponent}, rounded to a tenth of a mil as the standard requires. Area is π/4 × d²; resistance is the resistivity divided by the area ({copper} Ω·mm²/m for annealed copper and {aluminum} Ω·mm²/m for EC-H19 aluminum at {reference} °C). For the voltage a cable loses, use the {link}.'}
          </T>
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
