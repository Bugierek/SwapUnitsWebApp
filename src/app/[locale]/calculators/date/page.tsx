import * as React from 'react';

import { T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { DateCalculator } from '@/components/calculators/date-calculators';
import { Count, LongDate } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { USNO_LEAP_YEARS } from '@/lib/calculators/sources';
import { addToDate } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('date', {
  title: msg('Date Calculator: Add or Subtract Days, Weeks, Months and Years'),
  description: msg(
    'Find the date a number of days, weeks, months or years before or after any date, with the day of the week. Leap years and month ends are handled: January 31 plus one month is the last day of February.',
  ),
});

// 90 days after 15 January 2027, one month after 31 January 2027 (no 31 February), and 6 weeks before 1 March 2027.
const PLUS_DAYS = { start: { year: 2027, month: 1, day: 15 }, days: 90 };
const plusDays = expectAnswer(addToDate(PLUS_DAYS.start, { days: PLUS_DAYS.days }));
const MONTH_END = { start: { year: 2027, month: 1, day: 31 }, months: 1 };
const monthEnd = expectAnswer(addToDate(MONTH_END.start, { months: MONTH_END.months }));
const MINUS_WEEKS = { start: { year: 2027, month: 3, day: 1 }, weeks: 6 };
const minusWeeks = expectAnswer(addToDate(MINUS_WEEKS.start, { weeks: MINUS_WEEKS.weeks }, -1));

export default function DateCalculatorPage() {
  return (
    <CalculatorPage
      slug="date"
      intro={
        <p>
          <T>Pick a date and add or subtract years, months, weeks and days to get the date it lands on and its day of the week.</T>
        </p>
      }
      calculator={<DateCalculator />}
      faq={[
        {
          question: <T>How are months added when the day doesn&apos;t exist?</T>,
          answer: (
            <p>
              <T>
                The calculator keeps the day of the month and, when the new month is shorter, takes its last day: January 31 plus one
                month is February 28, or February 29 in a leap year. It says so under the result.
              </T>
            </p>
          ),
        },
        {
          question: <T>In what order are years, months, weeks and days added?</T>,
          answer: (
            <p>
              <T>Years and months first, then weeks and days. A week is always 7 days, while months and years add calendar months.</T>
            </p>
          ),
        },
        {
          question: <T>Are leap years counted?</T>,
          answer: (
            <p>
              <T>
                Yes, with the Gregorian calendar&apos;s rule: a year divisible by 4 is a leap year, except century years not divisible
                by 400. So 2000 had a February 29 and 2100 won&apos;t.
              </T>
            </p>
          ),
        },
      ]}
      sources={[USNO_LEAP_YEARS]}
    >
      <CalculatorSection id="date-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T vars={{ start: <LongDate date={PLUS_DAYS.start} />, amount: <Count unit="days" count={PLUS_DAYS.days} />, date: <Strong><LongDate date={plusDays.date} /></Strong> }}>
              {'{start} + {amount} = {date}'}
            </T>
          </li>
          <li>
            <T vars={{ start: <LongDate date={MONTH_END.start} />, amount: <Count unit="months" count={MONTH_END.months} />, date: <Strong><LongDate date={monthEnd.date} /></Strong> }}>
              {'{start} + {amount} = {date}, the last day of that month'}
            </T>
          </li>
          <li>
            <T vars={{ start: <LongDate date={MINUS_WEEKS.start} />, amount: <Count unit="weeks" count={MINUS_WEEKS.weeks} />, date: <Strong><LongDate date={minusWeeks.date} /></Strong> }}>
              {'{start} − {amount} = {date}'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
