import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { HoursCalculator } from '@/components/calculators/hours-calculator';
import { ClockTime } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { formatMoney, formatPlain } from '@/lib/calculators/format';
import { DOL_OVERTIME, SP330_TIME_UNITS } from '@/lib/calculators/sources';
import { OVERTIME_AFTER_HOURS, OVERTIME_RATE, timeCard, toSeconds as at } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('hours', {
  title: msg('Hours Calculator: Time Card with Breaks and Overtime'),
  description: msg(
    'Add up a week of hours worked from clock-in and clock-out times less unpaid breaks, in hours and minutes and in decimal hours, with overtime over 40 hours and pay at an hourly rate.',
  ),
});

// Five days from 9:00 to 17:30 with a 30-minute break, then five from 8:00 to 17:00 with none at $20 an hour.
const WEEK = { start: at(9), end: at(17, 30), breakMinutes: 30 };
const week = expectAnswer(timeCard(Array(5).fill(WEEK)));
const LONG = { start: at(8), end: at(17), breakMinutes: 0, rate: 20 };
const long = expectAnswer(timeCard(Array(5).fill(LONG), LONG.rate));
const longPay = long.pay!;

const hours = (value: number) => formatPlain(value, 6);
const dollars = (value: number) => '$' + formatMoney(value);
export default function HoursCalculatorPage() {
  return (
    <CalculatorPage
      slug="hours"
      intro={
        <p>
          <T>
            Enter the times you clocked in and out each day and the length of any unpaid break. The calculator adds up the week in
            hours and minutes and in decimal hours, splits off overtime and, with an hourly rate, works out the pay.
          </T>
        </p>
      }
      calculator={<HoursCalculator />}
      faq={[
        {
          question: <T>How are hours worked calculated?</T>,
          answer: (
            <p>
              <T>
                For each day, the clock-out time minus the clock-in time, less the unpaid break. A clock-out earlier than the clock-in is
                taken as the next morning, so a shift from 22:00 to 06:00 is 8 hours.
              </T>
            </p>
          ),
        },
        {
          question: <T>How do I convert hours and minutes to decimal hours?</T>,
          answer: (
            <p>
              <T>Divide the minutes by 60 and add them to the hours: 7 hours 45 minutes is 7 + 45 ÷ 60 = 7.75 hours. Pay is worked out on decimal hours.</T>
            </p>
          ),
        },
        {
          question: <T>How is overtime worked out?</T>,
          answer: (
            <p>
              <T vars={{ hours: <N>{String(OVERTIME_AFTER_HOURS)}</N>, rate: <N>{String(OVERTIME_RATE)}</N> }}>
                {'Under the US Fair Labor Standards Act, covered employees who aren\'t exempt get overtime for hours over {hours} in a workweek, at no less than {rate} times their regular rate. The workweek is a fixed, recurring 7 days, and weeks can\'t be averaged. The calculator applies this federal rule only, not state rules.'}
              </T>
            </p>
          ),
        },
      ]}
      sources={[DOL_OVERTIME, SP330_TIME_UNITS]}
    >
      <CalculatorSection id="hours-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T
              vars={{
                start: <ClockTime seconds={WEEK.start} />,
                end: <ClockTime seconds={WEEK.end} />,
                break: <N>{String(WEEK.breakMinutes)}</N>,
                day: <N>{hours(week.totalHours / 5)}</N>,
                total: <Strong>{hours(week.totalHours)}</Strong>,
              }}
            >
              {'Monday to Friday, {start} to {end} with a {break}-minute break: {day} hours a day, {total} hours a week, no overtime.'}
            </T>
          </li>
          <li>
            <T
              vars={{
                start: <ClockTime seconds={LONG.start} />,
                end: <ClockTime seconds={LONG.end} />,
                rate: <N>{dollars(LONG.rate)}</N>,
                total: <N>{hours(long.totalHours)}</N>,
                regular: <N>{hours(long.regularHours)}</N>,
                overtime: <N>{hours(long.overtimeHours)}</N>,
                regularPay: <N>{dollars(longPay.regular)}</N>,
                overtimePay: <N>{dollars(longPay.overtime)}</N>,
                pay: <Strong>{dollars(longPay.total)}</Strong>,
              }}
            >
              {'Monday to Friday, {start} to {end} with no break, at {rate} an hour: {total} hours, of which {regular} regular ({regularPay}) and {overtime} overtime at time and a half ({overtimePay}), so {pay} for the week.'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
