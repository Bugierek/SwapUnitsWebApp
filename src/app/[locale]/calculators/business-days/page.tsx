import * as React from 'react';

import { T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { BusinessDaysCalculator } from '@/components/calculators/date-calculators';
import { Count, LongDate } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { US_CODE_HOLIDAYS } from '@/lib/calculators/sources';
import { HOLIDAY_NAMES, addBusinessDays, businessDaysBetween, toDayNumber, usFederalHolidays } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('business-days', {
  title: msg('Business Days Calculator: Workdays Between Dates, with US Holidays'),
  description: msg(
    'Count the business days (Monday to Friday) between two dates, or add business days to a date, leaving out US federal holidays. A holiday on a Saturday is observed on the Friday before, one on a Sunday on the Monday after.',
  ),
});

// January 2027 with and without its holidays, and 10 business days from 17 December 2027.
const JANUARY = { start: { year: 2027, month: 1, day: 1 }, end: { year: 2027, month: 1, day: 31 } };
const january = expectAnswer(businessDaysBetween(JANUARY.start, JANUARY.end, { countStartDay: true }));
const januaryWorkdays = expectAnswer(businessDaysBetween(JANUARY.start, JANUARY.end, { countStartDay: true, skipHolidays: true }));
const DEADLINE = { start: { year: 2027, month: 12, day: 17 }, count: 10 };
const deadline = expectAnswer(addBusinessDays(DEADLINE.start, DEADLINE.count, { skipHolidays: true }));

// The holidays of the year the page is built in and the next.
const BUILD_YEAR = new Date().getUTCFullYear();
const HOLIDAY_YEARS = [BUILD_YEAR, BUILD_YEAR + 1];
const HOLIDAY_ROWS = usFederalHolidays(BUILD_YEAR).map(({ key }) => ({
  key,
  years: HOLIDAY_YEARS.map((year) => usFederalHolidays(year).find((holiday) => holiday.key === key)!),
}));

// The table's padding is narrower than the default, so three columns fit a phone.
const CELL_CLASS = 'px-2 py-3 first:pl-0';

export default function BusinessDaysPage() {
  return (
    <CalculatorPage
      slug="business-days"
      intro={
        <p>
          <T>
            Count the working days, Monday to Friday, between two dates, or find the date a number of business days away. US federal
            holidays are left out unless you turn them off.
          </T>
        </p>
      }
      calculator={<BusinessDaysCalculator />}
      faq={[
        {
          question: <T>What counts as a business day?</T>,
          answer: (
            <p>
              <T>Monday to Friday, less the US federal holidays that fall on those days when holidays are on. The start date isn&apos;t counted unless you tick it; the end date is.</T>
            </p>
          ),
        },
        {
          question: <T>Which holidays are left out?</T>,
          answer: (
            <p>
              <T>
                The eleven legal public holidays of US federal law, listed in the table below: New Year&apos;s Day, the Birthday of Martin
                Luther King, Jr., Washington&apos;s Birthday, Memorial Day, Juneteenth, Independence Day, Labor Day, Columbus Day, Veterans
                Day, Thanksgiving Day and Christmas Day. State and company holidays aren&apos;t included.
              </T>
            </p>
          ),
        },
        {
          question: <T>What happens when a holiday falls on a weekend?</T>,
          answer: (
            <p>
              <T>A holiday on a Saturday is observed on the Friday before and one on a Sunday on the Monday after, as for federal employees. The calculator leaves out the observed day.</T>
            </p>
          ),
        },
      ]}
      sources={[US_CODE_HOLIDAYS]}
    >
      <CalculatorSection id="business-days-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T
              vars={{
                start: <LongDate date={JANUARY.start} />,
                end: <LongDate date={JANUARY.end} />,
                weekdays: <Count unit="businessDays" count={january.businessDays} />,
                workdays: <Strong><Count unit="businessDays" count={januaryWorkdays.businessDays} /></Strong>,
                holidays: <Count unit="days" count={januaryWorkdays.holidays.length} />,
              }}
            >
              {'{start} to {end}, both counted: {weekdays} without holidays, {workdays} with them ({holidays} off).'}
            </T>
          </li>
          <li>
            <T
              vars={{
                start: <LongDate date={DEADLINE.start} />,
                count: <Count unit="businessDays" count={DEADLINE.count} />,
                date: <Strong><LongDate date={deadline.date} /></Strong>,
              }}
            >
              {'{count} after {start}, skipping Christmas and New Year\'s Day: {date}'}
            </T>
          </li>
        </ul>
      </CalculatorSection>

      <CalculatorSection id="business-days-holidays" title={msg('US federal holidays')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={CELL_CLASS}>
                <T>Holiday</T>
              </TableHead>
              {HOLIDAY_YEARS.map((year) => (
                <TableHead key={year} className={CELL_CLASS}>
                  {year}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {HOLIDAY_ROWS.map((row) => (
              <TableRow key={row.key}>
                <TableCell className={`${CELL_CLASS} font-medium text-foreground`}>
                  <T text={HOLIDAY_NAMES[row.key]} />
                </TableCell>
                {row.years.map((holiday) => (
                  <TableCell key={holiday.date.year} className={CELL_CLASS}>
                    <span className="whitespace-nowrap">
                      <LongDate date={holiday.observed} short />
                    </span>
                    {toDayNumber(holiday.observed) !== toDayNumber(holiday.date) && (
                      <span className="block text-xs">
                        <T vars={{ date: <LongDate date={holiday.date} short /> }}>{'observed, for {date}'}</T>
                      </span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p>
          <T>The dates shown are the days off: a holiday on a weekend is observed on the nearest weekday.</T>
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
