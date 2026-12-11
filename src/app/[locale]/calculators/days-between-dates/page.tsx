import * as React from 'react';

import { T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { DaysBetweenCalculator } from '@/components/calculators/date-calculators';
import { Count, Counts, LongDate } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { USNO_LEAP_YEARS } from '@/lib/calculators/sources';
import { daysBetween } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('days-between-dates', {
  title: msg('Days Between Dates Calculator (Day Counter)'),
  description: msg(
    'Count the days between two dates, also in weeks and days and in years, months and days, with the option to count the end date too. Leap years are included.',
  ),
});

// A whole year, with and without its last day, and from 1 January to 4 July 2027.
const YEAR = { start: { year: 2026, month: 1, day: 1 }, end: { year: 2026, month: 12, day: 31 } };
const year = expectAnswer(daysBetween(YEAR.start, YEAR.end));
const wholeYear = expectAnswer(daysBetween(YEAR.start, YEAR.end, true));
const SUMMER = { start: { year: 2027, month: 1, day: 1 }, end: { year: 2027, month: 7, day: 4 } };
const summer = expectAnswer(daysBetween(SUMMER.start, SUMMER.end));

export default function DaysBetweenDatesPage() {
  return (
    <CalculatorPage
      slug="days-between-dates"
      intro={
        <p>
          <T>Pick two dates to count the days from one to the other, and the same span in weeks and days and in years, months and days.</T>
        </p>
      }
      calculator={<DaysBetweenCalculator />}
      faq={[
        {
          question: <T>Is the end date counted?</T>,
          answer: (
            <p>
              <T
                vars={{
                  days: <Count unit="days" count={year.days} />,
                  whole: <Count unit="days" count={wholeYear.days} />,
                }}
              >
                {'Not by default: the count is the end date minus the start date, the way nights are counted, so 1 January to 31 December is {days}. Tick "Count the end date too" to count both dates, which gives {whole}.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Are leap years counted?</T>,
          answer: (
            <p>
              <T>
                Yes. A year divisible by 4 has a February 29, except century years not divisible by 400, so a span that crosses February
                in a leap year is a day longer.
              </T>
            </p>
          ),
        },
        {
          question: <T>What if the end date is before the start date?</T>,
          answer: (
            <p>
              <T>The calculator counts the days between them anyway and notes that the end date comes first.</T>
            </p>
          ),
        },
      ]}
      sources={[USNO_LEAP_YEARS]}
    >
      <CalculatorSection id="days-between-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T
              vars={{
                start: <LongDate date={YEAR.start} />,
                end: <LongDate date={YEAR.end} />,
                days: <Strong><Count unit="days" count={year.days} /></Strong>,
                whole: <Count unit="days" count={wholeYear.days} />,
              }}
            >
              {'{start} to {end}: {days}, or {whole} counting the end date'}
            </T>
          </li>
          <li>
            <T
              vars={{
                start: <LongDate date={SUMMER.start} />,
                end: <LongDate date={SUMMER.end} />,
                days: <Strong><Count unit="days" count={summer.days} /></Strong>,
                weeks: <Counts parts={[['weeks', summer.weeks], ['days', summer.weekRest]]} />,
                months: <Counts parts={[['months', summer.totalMonths], ['days', summer.monthRest]]} />,
              }}
            >
              {'{start} to {end}: {days}, which is {weeks}, or {months}'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
