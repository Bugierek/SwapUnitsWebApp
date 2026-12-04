import * as React from 'react';
import Link from 'next/link';

import { DocumentTitle, N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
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
  { label: msg('DC and single-phase'), system: 'ac-single' },
  { label: msg('Three-phase (line to line)'), system: 'ac-three' },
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
          <DocumentTitle title={msg('Voltage Drop Calculator (AWG or mm², Copper and Aluminum)')} />
          <T>
            Current flowing through a cable loses some voltage in the wire&apos;s own resistance, so the load gets a little less than
            the supply. Enter the wire size, the one-way length, the current and the supply voltage to see how much.
          </T>
        </p>
      }
      calculator={<VoltageDropCalculator />}
      faq={[
        {
          question: <T>Why is the length doubled?</T>,
          answer: (
            <p>
              <T>
                The current goes out on one conductor and comes back on another, so a 100 ft run has 200 ft of wire in the circuit.
                In a balanced three-phase circuit the drop between two lines is √3 times one line&apos;s drop, so the factor is √3
                (1.732) instead of 2.
              </T>
            </p>
          ),
        },
        {
          question: <T>How much voltage drop is acceptable?</T>,
          answer: (
            <p>
              <T>
                That depends on the rules for the installation and on the equipment: codes and guides set their own limits, usually
                a few percent. The calculator gives the drop as a percentage of the supply so you can compare it with the limit that
                applies.
              </T>
            </p>
          ),
        },
        {
          question: <T>How do I reduce voltage drop?</T>,
          answer: (
            <p>
              <T>
                Use a larger wire (each step down in AWG number cuts resistance by about a fifth), shorten the run, or use a higher
                supply voltage for the same power, which lowers the current. Copper drops less than aluminum of the same size.
              </T>
            </p>
          ),
        },
        {
          question: <T>How much more does aluminum drop than copper?</T>,
          answer: (
            <p>
              <T
                vars={{
                  ratio: <N>{formatPlain(aluminum.resistivity20 / copper.resistivity20, 3)}</N>,
                  aluminum: <N>{String(aluminum.resistivity20)}</N>,
                  copper: <N>{String(copper.resistivity20)}</N>,
                }}
              >
                {'About {ratio} times as much for the same size, from the resistivities at 20 °C: {aluminum} Ω·mm²/m for EC-H19 aluminum and {copper} Ω·mm²/m for annealed copper. That is why aluminum cable is usually a size or two larger.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>What conductor temperature should I use?</T>,
          answer: (
            <p>
              <T
                vars={{
                  reference: REFERENCE_TEMPERATURE_C,
                  warm: WARM_C,
                  percent: <N>{copperWarmPercent}</N>,
                }}
              >
                {'The tables are at {reference} °C. A loaded cable runs warmer and has more resistance: copper at {warm} °C has {percent} % more. Use the temperature the cable is rated for to be on the safe side.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[NBS_HB100_COPPER, NBS_HB109_ALUMINUM, SP330_OHM_WATT]}
    >
      <CalculatorSection id="vd-formula" title={msg('Formula')}>
        <ul className="space-y-2">
          {VOLTAGE_DROP_CIRCUITS.map(({ label, system }) => (
            <li key={label}>
              <span className="font-medium text-foreground">
                <T text={label} />:{' '}
              </span>
              <Formula>{`VD = I × R × ${lengthFactor(system).label} × L`}</Formula>
            </li>
          ))}
          <li>
            <span className="font-medium text-foreground">
              <T>Resistance per metre</T>:{' '}
            </span>
            <Formula>{`R = ρ ÷ A × (1 + α × (T − ${REFERENCE_TEMPERATURE_C} °C))`}</Formula>
          </li>
        </ul>
        <p>
          <T
            vars={{
              reference: REFERENCE_TEMPERATURE_C,
              copperResistivity: <N>{String(copper.resistivity20)}</N>,
              copperAlpha: <N>{String(copper.alpha20)}</N>,
              aluminumResistivity: <N>{String(aluminum.resistivity20)}</N>,
              aluminumAlpha: <N>{String(aluminum.alpha20)}</N>,
              link: (
                <Link href={getCalculator('wire-gauge').path} className={LINK_CLASS}>
                  <T text={msg('wire gauge calculator')} />
                </Link>
              ),
            }}
          >
            {'I is the current, L the one-way length, A the cross-section in mm² and T the conductor temperature. ρ and α are the resistivity and temperature coefficient at {reference} °C: {copperResistivity} Ω·mm²/m and {copperAlpha} for annealed copper, {aluminumResistivity} Ω·mm²/m and {aluminumAlpha} for EC-H19 aluminum. AWG sizes are converted to mm² with the gauge\'s own formula (see the {link}).'}
          </T>
        </p>
      </CalculatorSection>

      <CalculatorSection id="vd-example" title={msg('Worked example')}>
        <p>
          <T
            vars={{
              current: EXAMPLE.current,
              voltage: EXAMPLE.voltage,
              length: EXAMPLE.lengthFt,
              gauge: EXAMPLE.gauge,
              area: <N>{formatPlain(example.areaMm2)}</N>,
            }}
          >
            {'A {current} A load on {voltage} V at the end of a {length} ft run of {gauge} AWG copper ({area} mm²), single-phase:'}
          </T>
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <T
              vars={{
                resistivity: <N>{String(copper.resistivity20)}</N>,
                area: <N>{formatPlain(example.areaMm2)}</N>,
                resistance: <N>{formatPlain(cold.resistancePerM)}</N>,
                reference: REFERENCE_TEMPERATURE_C,
              }}
            >
              {'R = {resistivity} ÷ {area} = {resistance} Ω per metre at {reference} °C'}
            </T>
          </li>
          <li>
            <T
              vars={{
                current: EXAMPLE.current,
                resistance: <N>{formatPlain(cold.resistancePerM)}</N>,
                factor: lengthFactor(EXAMPLE.system).label,
                length: <N>{formatPlain(example.lengthM)}</N>,
                drop: (
                  <span className="font-semibold text-foreground">
                    <N>{formatPlain(cold.drop, 3)}</N> V
                  </span>
                ),
                percent: <N>{formatPlain(cold.percent, 3)}</N>,
                voltage: EXAMPLE.voltage,
              }}
            >
              {'VD = {current} A × {resistance} Ω/m × {factor} × {length} m = {drop}, {percent} % of {voltage} V'}
            </T>
          </li>
          <li>
            <T
              vars={{
                warm: WARM_C,
                drop: (
                  <span className="font-semibold text-foreground">
                    <N>{formatPlain(warm.drop, 3)}</N> V
                  </span>
                ),
                percent: <N>{formatPlain(warm.percent, 3)}</N>,
                load: <N>{formatPlain(warm.loadVoltage)}</N>,
              }}
            >
              {'At {warm} °C: {drop} ({percent} %), leaving {load} V at the load'}
            </T>
          </li>
        </ul>
      </CalculatorSection>

      <CalculatorSection id="vd-limits" title={msg('What it leaves out')}>
        <p>
          <T>
            The calculation uses the conductors&apos; resistance only. On AC, large cables and long runs also have reactance, which adds
            to the drop when the power factor is below 1. Stranding, connections and the real conductor temperature change the
            result a little too, so treat it as an estimate and check against the rules for the installation.
          </T>
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
