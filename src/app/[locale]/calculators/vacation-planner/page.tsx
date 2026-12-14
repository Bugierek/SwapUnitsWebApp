import * as React from 'react';

import Link from '@/i18n/link';
import { T } from '@/i18n/components';
import { localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalculatorPage, CalculatorSection, LINK_CLASS, PageSection, TABLE_CELL_CLASS, calculatorMetadata } from '@/components/calculators/calculator-page';
import { VacationPlanner } from '@/components/calculators/vacation-planner';
import { Count } from '@/components/calculators/time-ui';
import { CountryFlag } from '@/components/country-flag';
import { HOLIDAY_PAGES } from '@/lib/calculators/country-pages';
import { expectAnswer } from '@/lib/calculators/electrical';
import { COUNTRIES, localeHolidayCountry } from '@/lib/calculators/holidays';
import { HOLIDAYS_PATH } from '@/lib/calculators/registry';
import { COUNTRY_HOLIDAY_SOURCES } from '@/lib/calculators/sources';
import { planVacation } from '@/lib/calculators/vacation-planner';
import { WORKING_DAYS_YEAR } from '@/lib/calculators/working-days';

export const generateMetadata = calculatorMetadata('vacation-planner', {
  title: msg('Vacation Planner: Which Days to Take Off for the Most Days Off'),
  description: msg(
    'Plan your leave around public holidays and weekends: the vacation planner finds the days to take off for the longest breaks, in 16 countries and their regions, with your own days off added and every equally good plan to choose from.',
  ),
});

// The planner starts on the year of the public holidays pages; the next year can be picked too.
const YEARS = [WORKING_DAYS_YEAR, WORKING_DAYS_YEAR + 1];
const EXAMPLE_LEAVE_DAYS = 10;

// Each country's best plan for the example's leave days, with its first region's holidays.
const ROWS = HOLIDAY_PAGES.map((page) => {
  const best = expectAnswer(planVacation({ year: WORKING_DAYS_YEAR, country: page.country, leaveDays: EXAMPLE_LEAVE_DAYS })).plans[0];
  return { ...page, daysOff: best.daysOff, breaks: best.breaks.length, longest: Math.max(...best.breaks.map((item) => item.days)) };
});

export default async function VacationPlannerPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await localeParam(params);
  const yearText = String(WORKING_DAYS_YEAR);
  const leaveText = String(EXAMPLE_LEAVE_DAYS);

  return (
    <CalculatorPage
      slug="vacation-planner"
      intro={
        <p>
          <T>
            Pick a country, the year and how many leave days you have: the planner finds the days to take off around public holidays and
            weekends for the longest breaks, and lists every plan that is as good as the best.
          </T>
        </p>
      }
      calculator={<VacationPlanner years={YEARS} />}
      faq={[
        {
          question: <T>How does the planner pick the days?</T>,
          answer: (
            <p>
              <T>
                It tries every way of joining weekends, public holidays and your own days off with leave days, and keeps the plan with the
                most days off in its breaks; between plans with as many, the one that uses fewer leave days. Every day of a break counts,
                weekends and holidays included.
              </T>
            </p>
          ),
        },
        {
          question: <T>Why doesn&apos;t it suggest a Friday off before an ordinary weekend?</T>,
          answer: (
            <p>
              <T>
                Each break is built around a public holiday or one of your own days off on a weekday, where a leave day gives the most. A
                leave day next to an ordinary weekend gives three days off; next to a holiday weekend it often gives four or more.
              </T>
            </p>
          ),
        },
        {
          question: <T>What are equally good plans?</T>,
          answer: (
            <p>
              <T>
                Plans that give as many days off with as many leave days. Often the day before a holiday weekend gives as much as the day
                after it, so you can pick the plan whose dates suit you from the menu under the result.
              </T>
            </p>
          ),
        },
        {
          question: <T>Which holidays are counted?</T>,
          answer: (
            <p>
              <T vars={{ link: <Link href={HOLIDAYS_PATH} className={LINK_CLASS}><T>public holidays page</T></Link> }}>
                {'The public holidays the law sets for the chosen country or region, as listed on its {link}. Days off by custom, such as Christmas Eve where it isn\'t a holiday, Carnival in Brazil or a company\'s closing days, aren\'t included: add them as your own days off.'}
              </T>
            </p>
          ),
        },
        {
          question: <T>Does it follow my employer&apos;s leave rules?</T>,
          answer: (
            <p>
              <T>
                No. It assumes you work Monday to Friday and can take any working day of the year off. Your contract or collective agreement
                may set how leave is taken, periods when it can&apos;t be, and how part days count.
              </T>
            </p>
          ),
        },
      ]}
      sources={COUNTRY_HOLIDAY_SOURCES[localeHolidayCountry(locale)]}
    >
      <CalculatorSection id="vacation-how" title={msg('How the plan is made')}>
        <p>
          <T>
            A break is a run of days off in a row: weekends, public holidays, your own days off and the leave days that join them. One leave
            day that joins a Thursday holiday to the weekend gives four days off in a row.
          </T>
        </p>
        <p>
          <T>
            Working days are Monday to Friday, and leave is taken only on them, within the year. A break can run into the days off just
            after the year, such as a New Year weekend. Set a shortest break to plan a week or two away instead of long weekends.
          </T>
        </p>
      </CalculatorSection>

      <PageSection id="vacation-countries" title={msg('{count} leave days in {year} by country')} titleVars={{ count: leaveText, year: yearText }}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Country</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Days off</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Breaks</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Longest break</T>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row.country}>
                <TableCell className={TABLE_CELL_CLASS}>
                  <Link href={row.path} prefetch={false} className={`inline-flex items-center gap-2 ${LINK_CLASS}`}>
                    <CountryFlag country={row.country} />
                    <T text={COUNTRIES[row.country].label} />
                  </Link>
                </TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{row.daysOff}</TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{row.breaks}</TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>
                  <Count unit="days" count={row.longest} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-sm text-muted-foreground">
          <T vars={{ count: leaveText }}>
            {'The best plan for {count} leave days with breaks of any length, with England and Wales, Victoria and the holidays every German state shares. Each country links to its public holidays.'}
          </T>
        </p>
      </PageSection>
    </CalculatorPage>
  );
}
