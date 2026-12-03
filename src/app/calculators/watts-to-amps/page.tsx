import * as React from 'react';

import { CalculatorPage, CalculatorSection, PageSection, calculatorMetadata } from '@/components/calculators/calculator-page';
import { Formula } from '@/components/calculators/formula';
import { WattsAmpsCalculator } from '@/components/calculators/watts-amps-calculator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { POWER_FORMULAS, POWER_SYSTEMS, expectAnswer, solvePower, type PowerSystem } from '@/lib/calculators/electrical';
import { formatPlain, formatWithPrefix } from '@/lib/calculators/format';
import { MSU_POWER_FACTOR, SP330_OHM_WATT } from '@/lib/calculators/sources';

const TABLE_WATTS = [100, 500, 1000, 1500, 2000, 3000, 5000];
const TABLE_COLUMNS: Array<{ label: string; system: PowerSystem; voltage: number }> = [
  { label: '12 V DC', system: 'dc', voltage: 12 },
  { label: '120 V', system: 'ac-single', voltage: 120 },
  { label: '230 V', system: 'ac-single', voltage: 230 },
  { label: '240 V', system: 'ac-single', voltage: 240 },
];

export const metadata = calculatorMetadata('watts-to-amps', {
  title: 'Watts to Amps Calculator (DC, Single- and Three-Phase)',
  description:
    'Convert watts to amps, amps to watts, or find the voltage, for DC and single- or three-phase AC with a power factor. Formulas, worked examples and a table of amps at common voltages.',
});

const amps = (system: PowerSystem, power: number, voltage: number, powerFactor = 1) =>
  expectAnswer(solvePower({ system, target: 'current', power, voltage, powerFactor })).current;

// The division each example does, with its own numbers in the formula for its circuit.
const working = (system: PowerSystem, power: number, voltage: number, powerFactor: number) => {
  const watts = `${formatPlain(power)} W`;
  const volts = `${voltage} V`;
  if (system === 'ac-three') return `${watts} ÷ (${formatPlain(Math.sqrt(3))} × ${volts} × ${powerFactor})`;
  return powerFactor === 1 ? `${watts} ÷ ${volts}` : `${watts} ÷ (${volts} × ${powerFactor})`;
};

const EXAMPLES: Array<{ text: string; system: PowerSystem; power: number; voltage: number; powerFactor: number }> = [
  { text: 'A 1,500 W space heater on 120 V', system: 'ac-single', power: 1500, voltage: 120, powerFactor: 1 },
  { text: 'A 2 kW kettle on 230 V', system: 'ac-single', power: 2000, voltage: 230, powerFactor: 1 },
  { text: 'A 60 W car accessory on 12 V DC', system: 'dc', power: 60, voltage: 12, powerFactor: 1 },
  { text: 'A 10 kW three-phase motor on 400 V, power factor 0.85', system: 'ac-three', power: 10000, voltage: 400, powerFactor: 0.85 },
];

export default function WattsToAmpsPage() {
  return (
    <CalculatorPage
      slug="watts-to-amps"
      intro={
        <p>
          Watts measure power and amps measure current, so turning one into the other needs the voltage: amps = watts ÷ volts.
          On AC the power factor comes in too, and three-phase circuits add √3. Type any two of power, voltage and current and the third
          fills in.
        </p>
      }
      calculator={<WattsAmpsCalculator />}
      faq={[
        {
          question: 'How many amps is 1,500 watts?',
          answer: (
            <p>
              {formatPlain(amps('ac-single', 1500, 120))} A at 120 V and {formatPlain(amps('ac-single', 1500, 230))} A at 230 V, for a
              heater or another load with a power factor of 1. A motor of the same wattage draws more.
            </p>
          ),
        },
        {
          question: 'Can I convert watts to amps without the voltage?',
          answer: (
            <p>
              No. The same 1,000 W is {formatPlain(amps('dc', 1000, 12))} A from a 12 V battery and {formatPlain(amps('ac-single', 1000, 230))} A
              from a 230 V socket. Use the voltage printed on the device or the supply it runs from.
            </p>
          ),
        },
        {
          question: 'What is the power factor?',
          answer: (
            <p>
              A number between 0 and 1 for how well the current lines up with the voltage on AC. Resistance loads such as water
              heaters are 1.0; motors and other loads with coils are lower, so they draw more current for the same real power.
              The nameplate often gives it as PF or cos φ.
            </p>
          ),
        },
        {
          question: 'Why does three-phase power use √3?',
          answer: (
            <p>
              With the voltage measured between two lines, the power of a balanced three-phase load is √3 × V × I × PF, where √3 ≈
              1.732. For the same load, each line carries less current than a single-phase supply would.
            </p>
          ),
        },
        {
          question: 'What is the difference between watts and volt-amperes?',
          answer: (
            <p>
              Volt-amperes (VA) are volts times amps, the power the supply and wiring have to carry. Watts are the part that does
              work: VA × power factor. They are equal when the power factor is 1.
            </p>
          ),
        },
      ]}
      sources={[MSU_POWER_FACTOR, SP330_OHM_WATT]}
    >
      <CalculatorSection id="watts-formulas" title="Formulas">
        <ul className="space-y-2">
          {POWER_SYSTEMS.map(({ key, label }) => (
            <li key={key}>
              <span className="font-medium text-foreground">{label}: </span>
              <Formula>{POWER_FORMULAS[key].current}</Formula> and <Formula>{POWER_FORMULAS[key].power}</Formula>
              {key === 'ac-three' && ', with V the line-to-line voltage'}
            </li>
          ))}
        </ul>
        <p>P is real power in watts, I the current in amps, V the voltage in volts and PF the power factor.</p>
      </CalculatorSection>

      <CalculatorSection id="watts-examples" title="Worked examples">
        <ul className="space-y-2">
          {EXAMPLES.map(({ text, system, power, voltage, powerFactor }) => (
            <li key={text}>
              <span className="font-medium text-foreground">{text}: </span>
              {working(system, power, voltage, powerFactor)} ={' '}
              <span className="font-semibold text-foreground">{formatWithPrefix(amps(system, power, voltage, powerFactor), 'A')}</span>
            </li>
          ))}
        </ul>
      </CalculatorSection>

      <PageSection id="watts-table" title="Watts to amps table">
        <p className="text-sm text-muted-foreground">Amps for each load at a power factor of 1.</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Power</TableHead>
              {TABLE_COLUMNS.map((column) => (
                <TableHead key={column.label}>{column.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {TABLE_WATTS.map((watts) => (
              <TableRow key={watts}>
                <TableCell className="font-medium text-foreground">{formatPlain(watts)} W</TableCell>
                {TABLE_COLUMNS.map((column) => (
                  <TableCell key={column.label} className="tabular-nums text-muted-foreground">
                    {formatPlain(amps(column.system, watts, column.voltage), 3)} A
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </PageSection>
    </CalculatorPage>
  );
}
