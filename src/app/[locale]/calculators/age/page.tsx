import * as React from 'react';

import { T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { AgeCalculator } from '@/components/calculators/date-calculators';
import { Count, Counts, LongDate } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { USNO_LEAP_YEARS } from '@/lib/calculators/sources';
import { age } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('age', {
  title: msg('Age Calculator: Exact Age in Years, Months and Days'),
  description: msg(
    'Work out an exact age in years, months and days from a date of birth, the same age in months, weeks and days, the day of the week of the birth and how many days are left to the next birthday.',
  ),
});

// Someone born on 15 May 1990, on 10 December 2026; and someone born on 29 February 2000, on 28 February 2027.
const BORN = { birth: { year: 1990, month: 5, day: 15 }, on: { year: 2026, month: 12, day: 10 } };
const born = expectAnswer(age(BORN.birth, BORN.on));
const LEAP = { birth: { year: 2000, month: 2, day: 29 }, on: { year: 2027, month: 2, day: 28 } };
const leap = expectAnswer(age(LEAP.birth, LEAP.on));

export default function AgeCalculatorPage() {
  return (
    <CalculatorPage
      slug="age"
      intro={
        <p>
          <T>Enter a date of birth to get the exact age today, or on any other date, in years, months and days.</T>
        </p>
      }
      calculator={<AgeCalculator />}
      faq={[
        {
          question: <T>How is an exact age worked out?</T>,
          answer: (
            <p>
              <T>
                Count the whole years since the last birthday, then the whole months since the last time the day of birth came round,
                then the days left over. Someone born on 15 May is 6 months and some days past their birthday in December.
              </T>
            </p>
          ),
        },
        {
          question: <T>What about a birthday on 29 February?</T>,
          answer: (
            <p>
              <T>
                In years without a 29 February, this calculator counts the birthday on 28 February. Rules for other purposes, such as
                legal ages, can differ by country.
              </T>
            </p>
          ),
        },
        {
          question: <T>How many days old am I?</T>,
          answer: (
            <p>
              <T>The result shows the age in days too, counted from the date of birth to the date of the age, with every leap day included.</T>
            </p>
          ),
        },
      ]}
      sources={[USNO_LEAP_YEARS]}
    >
      <CalculatorSection id="age-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T
              vars={{
                birth: <LongDate date={BORN.birth} />,
                on: <LongDate date={BORN.on} />,
                age: <Strong><Counts parts={[['years', born.years], ['months', born.months], ['days', born.days]]} /></Strong>,
                days: <Count unit="days" count={born.totalDays} />,
                next: <Count unit="days" count={born.daysToBirthday} />,
              }}
            >
              {'Born {birth}, on {on}: {age} old, or {days}. The next birthday is in {next}.'}
            </T>
          </li>
          <li>
            <T
              vars={{
                birth: <LongDate date={LEAP.birth} />,
                on: <LongDate date={LEAP.on} />,
                age: <Strong><Count unit="years" count={leap.years} /></Strong>,
              }}
            >
              {'Born {birth}, on {on}: {age} old, since 2027 has no 29 February.'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
