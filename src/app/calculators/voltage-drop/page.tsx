import * as React from 'react';
import Link from 'next/link';

import { CalculatorPage, CalculatorSection, LINK_CLASS, calculatorMetadata } from '@/components/calculators/calculator-page';
import { Formula } from '@/components/calculators/formula';
import { VoltageDropCalculator } from '@/components/calculators/voltage-drop-calculator';
import { formatPlain } from '@/lib/calculators/format';
import { getCalculator } from '@/lib/calculators/registry';
import { NBS_HB100_COPPER, NBS_HB109_ALUMINUM, SP330_OHM_WATT } from '@/lib/calculators/sources';
import {
  CONDUCTORS,
  METERS_PER_FOOT,
  REFERENCE_TEMPERATURE_C,
  awgDimensions,
  lengthFactor,
  temperatureFactor,
  voltageDrop,
} from '@/lib/calculators/wire';
import { expectAnswer, type PowerSystem } from '@/lib/calculators/electrical';

const VOLTAGE_DROP_CIRCUITS: Array<{ label: string; system: PowerSystem }> = [
  { label: 'DC and single-phase', system: 'ac-single' },
  { label: 'Three-phase (line to line)', system: 'ac-three' },
];

export const metadata = calculatorMetadata('voltage-drop', {
  title: 'Voltage Drop Calculator (AWG or mm², Copper and Aluminum)',
  description:
    'Work out the voltage drop and the voltage at the load for a copper or aluminum cable from its AWG or mm² size, length and current, for DC, single-phase and three-phase circuits.',
});

const { copper, aluminum } = CONDUCTORS;
const WARM_C = 75;
const EXAMPLE = { gauge: '12', lengthFt: 100, current: 15, voltage: 120, system: 'ac-single' } as const;
const example = {
  ...EXAMPLE,
  material: 'copper' as const,
  areaMm2: awgDimensions(EXAMPLE.gauge).areaMm2,
  lengthM: EXAMPLE.lengthFt * METERS_PER_FOOT,
};
const cold = expectAnswer(voltageDrop(example));
const warm = expectAnswer(voltageDrop({ ...example, temperatureC: WARM_C }));
const copperWarmPercent = formatPlain((temperatureFactor('copper', WARM_C) - 1) * 100, 3);

export default function VoltageDropPage() {
  return (
    <CalculatorPage
      slug="voltage-drop"
      intro={
        <p>
          Current flowing through a cable loses some voltage in the wire&apos;s own resistance, so the load gets a little less than
          the supply. Enter the wire size, the one-way length, the current and the supply voltage to see how much.
        </p>
      }
      calculator={<VoltageDropCalculator />}
      faq={[
        {
          question: 'Why is the length doubled?',
          answer: (
            <p>
              The current goes out on one conductor and comes back on another, so a 100 ft run has 200 ft of wire in the circuit.
              In a balanced three-phase circuit the drop between two lines is √3 times one line&apos;s drop, so the factor is √3
              (1.732) instead of 2.
            </p>
          ),
        },
        {
          question: 'How much voltage drop is acceptable?',
          answer: (
            <p>
              That depends on the rules for the installation and on the equipment: codes and guides set their own limits, usually
              a few percent. The calculator gives the drop as a percentage of the supply so you can compare it with the limit that
              applies.
            </p>
          ),
        },
        {
          question: 'How do I reduce voltage drop?',
          answer: (
            <p>
              Use a larger wire (each step down in AWG number cuts resistance by about a fifth), shorten the run, or use a higher
              supply voltage for the same power, which lowers the current. Copper drops less than aluminum of the same size.
            </p>
          ),
        },
        {
          question: 'How much more does aluminum drop than copper?',
          answer: (
            <p>
              About {formatPlain(aluminum.resistivity20 / copper.resistivity20, 3)} times as much for the same size, from the
              resistivities at 20 °C: {aluminum.resistivity20} Ω·mm²/m for EC-H19 aluminum and {copper.resistivity20} Ω·mm²/m for
              annealed copper. That is why aluminum cable is usually a size or two larger.
            </p>
          ),
        },
        {
          question: 'What conductor temperature should I use?',
          answer: (
            <p>
              The tables are at {REFERENCE_TEMPERATURE_C} °C. A loaded cable runs warmer and has more resistance: copper at {WARM_C} °C
              has {copperWarmPercent} % more. Use the temperature the cable is rated for to be on the safe side.
            </p>
          ),
        },
      ]}
      sources={[NBS_HB100_COPPER, NBS_HB109_ALUMINUM, SP330_OHM_WATT]}
    >
      <CalculatorSection id="vd-formula" title="Formula">
        <ul className="space-y-2">
          {VOLTAGE_DROP_CIRCUITS.map(({ label, system }) => (
            <li key={label}>
              <span className="font-medium text-foreground">{label}: </span>
              <Formula>{`VD = I × R × ${lengthFactor(system).label} × L`}</Formula>
            </li>
          ))}
          <li>
            <span className="font-medium text-foreground">Resistance per metre: </span>
            <Formula>{`R = ρ ÷ A × (1 + α × (T − ${REFERENCE_TEMPERATURE_C} °C))`}</Formula>
          </li>
        </ul>
        <p>
          I is the current, L the one-way length, A the cross-section in mm² and T the conductor temperature. ρ and α are the
          resistivity and temperature coefficient at {REFERENCE_TEMPERATURE_C} °C: {copper.resistivity20} Ω·mm²/m and {copper.alpha20} for annealed
          copper, {aluminum.resistivity20} Ω·mm²/m and {aluminum.alpha20} for EC-H19 aluminum. AWG sizes are converted to mm² with
          the gauge&apos;s own formula (see the{' '}
          <Link href={getCalculator('wire-gauge').path} className={LINK_CLASS}>
            wire gauge calculator
          </Link>
          ).
        </p>
      </CalculatorSection>

      <CalculatorSection id="vd-example" title="Worked example">
        <p>
          A {EXAMPLE.current} A load on {EXAMPLE.voltage} V at the end of a {EXAMPLE.lengthFt} ft run of {EXAMPLE.gauge} AWG copper (
          {formatPlain(example.areaMm2)} mm²), single-phase:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            R = {copper.resistivity20} ÷ {formatPlain(example.areaMm2)} = {formatPlain(cold.resistancePerM)} Ω per metre at{' '}
            {REFERENCE_TEMPERATURE_C} °C
          </li>
          <li>
            VD = {EXAMPLE.current} A × {formatPlain(cold.resistancePerM)} Ω/m × {lengthFactor(EXAMPLE.system).label} ×{' '}
            {formatPlain(example.lengthM)} m = <span className="font-semibold text-foreground">{formatPlain(cold.drop, 3)} V</span>,{' '}
            {formatPlain(cold.percent, 3)} % of {EXAMPLE.voltage} V
          </li>
          <li>
            At {WARM_C} °C: <span className="font-semibold text-foreground">{formatPlain(warm.drop, 3)} V</span> (
            {formatPlain(warm.percent, 3)} %), leaving {formatPlain(warm.loadVoltage)} V at the load
          </li>
        </ul>
      </CalculatorSection>

      <CalculatorSection id="vd-limits" title="What it leaves out">
        <p>
          The calculation uses the conductors&apos; resistance only. On AC, large cables and long runs also have reactance, which adds
          to the drop when the power factor is below 1. Stranding, connections and the real conductor temperature change the
          result a little too, so treat it as an estimate and check against the rules for the installation.
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
