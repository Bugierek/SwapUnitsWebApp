import * as React from 'react';
import Link from 'next/link';

import { CalculatorPage, CalculatorSection, LINK_CLASS, calculatorMetadata } from '@/components/calculators/calculator-page';
import { Formula } from '@/components/calculators/formula';
import { OhmsLawCalculator } from '@/components/calculators/ohms-law-calculator';
import { OHMS_LAW_FORMULAS, OHMS_LAW_QUANTITIES, expectAnswer, solveOhmsLaw } from '@/lib/calculators/electrical';
import { formatWithPrefix } from '@/lib/calculators/format';
import { getCalculator } from '@/lib/calculators/registry';
import { SP330_OHM_WATT } from '@/lib/calculators/sources';

export const metadata = calculatorMetadata('ohms-law', {
  title: "Ohm's Law Calculator (Volts, Amps, Ohms, Watts)",
  description:
    "Enter any two of voltage, current, resistance and power to get the other two. All twelve Ohm's law and power formulas, with worked examples such as sizing an LED resistor.",
});

// 12 V across 6 Ω, and an LED on 5 V that drops 2 V and wants 20 mA, so its resistor takes 3 V.
const LED = { supply: 5, forward: 2, current: 0.02 };
const simple = expectAnswer(solveOhmsLaw({ voltage: 12, resistance: 6 })).values;
const led = expectAnswer(solveOhmsLaw({ voltage: LED.supply - LED.forward, current: LED.current })).values;

const volts = (value: number) => formatWithPrefix(value, 'V');
const amps = (value: number) => formatWithPrefix(value, 'A');
const ohms = (value: number) => formatWithPrefix(value, 'Ω');
const watts = (value: number) => formatWithPrefix(value, 'W');

export default function OhmsLawPage() {
  return (
    <CalculatorPage
      slug="ohms-law"
      intro={
        <p>
          Ohm&apos;s law ties voltage, current and resistance together: V = I × R. With power (P = V × I) that makes four
          quantities, and any two give the other two. Type two values and the other two fill in; type into any field and the
          rest update.
        </p>
      }
      calculator={<OhmsLawCalculator />}
      faq={[
        {
          question: "What is Ohm's law?",
          answer: (
            <p>
              The current through a resistance is the voltage across it divided by the resistance: I = V ÷ R, or V = I × R. It is
              where the ohm comes from: one ohm is one volt per ampere.
            </p>
          ),
        },
        {
          question: 'Why is power part of it?',
          answer: (
            <p>
              Power is volts times amps (P = V × I). Putting V = I × R into it gives P = I² × R and P = V² ÷ R, which is how the
              calculator gets any two quantities from the other two.
            </p>
          ),
        },
        {
          question: 'Does it work for AC?',
          answer: (
            <p>
              For resistance loads such as heaters and incandescent lamps, yes, with RMS volts and amps. Motors, transformers and
              capacitors also have reactance, so their current depends on more than the resistance; see the{' '}
              <Link href={getCalculator('watts-to-amps').path} className={LINK_CLASS}>
                watts to amps calculator
              </Link>{' '}
              for power with a power factor.
            </p>
          ),
        },
        {
          question: 'How do I pick a resistor for an LED?',
          answer: (
            <p>
              Subtract the LED&apos;s forward voltage from the supply and divide by the current you want. For {volts(LED.supply)}, a{' '}
              {volts(LED.forward)} LED and {amps(LED.current)}: {volts(led.voltage)} ÷ {amps(led.current)} = {ohms(led.resistance)},
              dissipating {watts(led.power)}. Round up to the
              next{' '}
              <Link href={getCalculator('resistor-color-code').path} className={LINK_CLASS}>
                standard resistor value
              </Link>
              .
            </p>
          ),
        },
      ]}
      sources={[SP330_OHM_WATT]}
    >
      <CalculatorSection id="ohms-formulas" title="All twelve formulas">
        <div className="grid gap-3 sm:grid-cols-2">
          {OHMS_LAW_FORMULAS.map((group) => (
            <div key={group.key} className="space-y-1.5">
              <p className="font-medium text-foreground">
                {group.name} ({group.symbol})
              </p>
              <ul className="flex flex-wrap gap-2">
                {group.formulas.map((form) => (
                  <li key={form}>
                    <Formula>{form}</Formula>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p>
          {OHMS_LAW_QUANTITIES.map((quantity) => `${quantity.symbol} is ${quantity.name.toLowerCase()} in ${quantity.unit}`).join(', ')}.
        </p>
      </CalculatorSection>

      <CalculatorSection id="ohms-examples" title="Worked examples">
        <ul className="space-y-2">
          <li>
            <span className="font-medium text-foreground">
              {volts(simple.voltage)} across {ohms(simple.resistance)}:{' '}
            </span>
            I = {volts(simple.voltage)} ÷ {ohms(simple.resistance)} = <span className="font-semibold text-foreground">{amps(simple.current)}</span>,
            and P = {volts(simple.voltage)} × {amps(simple.current)} ={' '}
            <span className="font-semibold text-foreground">{watts(simple.power)}</span>.
          </li>
          <li>
            <span className="font-medium text-foreground">An LED resistor: </span>
            {volts(LED.supply)} supply, LED forward voltage {volts(LED.forward)}, {amps(LED.current)}. The resistor takes{' '}
            {volts(led.voltage)}, so R = {volts(led.voltage)} ÷ {amps(led.current)} ={' '}
            <span className="font-semibold text-foreground">{ohms(led.resistance)}</span> and P = {volts(led.voltage)} × {amps(led.current)} ={' '}
            <span className="font-semibold text-foreground">{watts(led.power)}</span>, well within a ¼ W resistor.
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
