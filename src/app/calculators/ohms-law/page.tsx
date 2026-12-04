import * as React from 'react';
import Link from 'next/link';

import { DocumentTitle, N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, LINK_CLASS, calculatorMetadata } from '@/components/calculators/calculator-page';
import { Lower } from '@/components/calculators/calculator-ui';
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
          <DocumentTitle title={msg("Ohm's Law Calculator (Volts, Amps, Ohms, Watts)")} />
          <T>
            Ohm&apos;s law ties voltage, current and resistance together: V = I × R. With power (P = V × I) that makes four
            quantities, and any two give the other two. Type two values and the other two fill in; type into any field and the
            rest update.
          </T>
        </p>
      }
      calculator={<OhmsLawCalculator />}
      faq={[
        {
          question: <T>What is Ohm&apos;s law?</T>,
          answer: (
            <p>
              <T>
                The current through a resistance is the voltage across it divided by the resistance: I = V ÷ R, or V = I × R. It is
                where the ohm comes from: one ohm is one volt per ampere.
              </T>
            </p>
          ),
        },
        {
          question: <T>Why is power part of it?</T>,
          answer: (
            <p>
              <T>
                Power is volts times amps (P = V × I). Putting V = I × R into it gives P = I² × R and P = V² ÷ R, which is how the
                calculator gets any two quantities from the other two.
              </T>
            </p>
          ),
        },
        {
          question: <T>Does it work for AC?</T>,
          answer: (
            <p>
              <T
                vars={{
                  link: (
                    <Link href={getCalculator('watts-to-amps').path} className={LINK_CLASS}>
                      <T text={msg('watts to amps calculator')} />
                    </Link>
                  ),
                }}
              >
                {'For resistance loads such as heaters and incandescent lamps, yes, with RMS volts and amps. Motors, transformers and capacitors also have reactance, so their current depends on more than the resistance; see the {link} for power with a power factor.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>How do I pick a resistor for an LED?</T>,
          answer: (
            <p>
              <T
                vars={{
                  supply: <N>{volts(LED.supply)}</N>,
                  forward: <N>{volts(LED.forward)}</N>,
                  current: <N>{amps(LED.current)}</N>,
                  drop: <N>{volts(led.voltage)}</N>,
                  resistance: <N>{ohms(led.resistance)}</N>,
                  power: <N>{watts(led.power)}</N>,
                  link: (
                    <Link href={getCalculator('resistor-color-code').path} className={LINK_CLASS}>
                      <T text={msg('standard resistor value')} />
                    </Link>
                  ),
                }}
              >
                {'Subtract the LED\'s forward voltage from the supply and divide by the current you want. For {supply}, a {forward} LED and {current}: {drop} ÷ {current} = {resistance}, dissipating {power}. Round up to the next {link}.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[SP330_OHM_WATT]}
    >
      <CalculatorSection id="ohms-formulas" title={msg('All twelve formulas')}>
        <div className="grid gap-3 sm:grid-cols-2">
          {OHMS_LAW_FORMULAS.map((group) => (
            <div key={group.key} className="space-y-1.5">
              <p className="font-medium text-foreground">
                <T vars={{ name: <T text={group.name} />, symbol: group.symbol }}>{'{name} ({symbol})'}</T>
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
          {OHMS_LAW_QUANTITIES.map((quantity, index) => (
            <React.Fragment key={quantity.key}>
              {index > 0 && ', '}
              <T vars={{ symbol: quantity.symbol, name: <Lower text={quantity.name} />, unit: quantity.unit }}>
                {'{symbol} is {name} in {unit}'}
              </T>
            </React.Fragment>
          ))}
          .
        </p>
      </CalculatorSection>

      <CalculatorSection id="ohms-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <span className="font-medium text-foreground">
              <T vars={{ voltage: <N>{volts(simple.voltage)}</N>, resistance: <N>{ohms(simple.resistance)}</N> }}>
                {'{voltage} across {resistance}'}
              </T>
              :{' '}
            </span>
            <T
              vars={{
                voltage: <N>{volts(simple.voltage)}</N>,
                resistance: <N>{ohms(simple.resistance)}</N>,
                current: (
                  <span className="font-semibold text-foreground">
                    <N>{amps(simple.current)}</N>
                  </span>
                ),
                currentValue: <N>{amps(simple.current)}</N>,
                power: (
                  <span className="font-semibold text-foreground">
                    <N>{watts(simple.power)}</N>
                  </span>
                ),
              }}
            >
              {'I = {voltage} ÷ {resistance} = {current}, and P = {voltage} × {currentValue} = {power}.'}
            </T>
          </li>
          <li>
            <span className="font-medium text-foreground">
              <T>An LED resistor</T>:{' '}
            </span>
            <T
              vars={{
                supply: <N>{volts(LED.supply)}</N>,
                forward: <N>{volts(LED.forward)}</N>,
                current: <N>{amps(LED.current)}</N>,
                drop: <N>{volts(led.voltage)}</N>,
                resistance: (
                  <span className="font-semibold text-foreground">
                    <N>{ohms(led.resistance)}</N>
                  </span>
                ),
                power: (
                  <span className="font-semibold text-foreground">
                    <N>{watts(led.power)}</N>
                  </span>
                ),
              }}
            >
              {'{supply} supply, LED forward voltage {forward}, {current}. The resistor takes {drop}, so R = {drop} ÷ {current} = {resistance} and P = {drop} × {current} = {power}, well within a ¼ W resistor.'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
