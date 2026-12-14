import * as React from 'react';

import { T } from '@/i18n/components';
import { localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalculatorPage, CalculatorSection, PageSection, Strong, TABLE_CELL_CLASS, calculatorMetadata } from '@/components/calculators/calculator-page';
import { BusinessDaysCalculator } from '@/components/calculators/business-days-calculator';
import { Count, HolidayDate, LongDate } from '@/components/calculators/time-ui';
import { CountryLinks } from '@/components/calculators/country-links';
import { workingDaysPath } from '@/lib/calculators/country-pages';
import { expectAnswer } from '@/lib/calculators/electrical';
import { addBusinessDays, businessDaysBetween } from '@/lib/calculators/business-days';
import { COUNTRIES, HOLIDAY_NAMES, countryRegions, localeHolidayCountry, publicHolidays, type CountryCode, type HolidayKey, type RegionCode } from '@/lib/calculators/holidays';
import { COUNTRY_HOLIDAY_SOURCES } from '@/lib/calculators/sources';
import { WORKING_DAYS_YEAR } from '@/lib/calculators/working-days';

export const generateMetadata = calculatorMetadata('business-days', {
  title: msg('Business Days Calculator: Workdays Between Dates, with Public Holidays'),
  description: msg(
    'Count the business days (Monday to Friday) between two dates, or add business days to a date, leaving out the public holidays of the country you choose, with regions for the UK, Germany and Australia.',
  ),
});

// The worked examples use US federal holidays: January 2027 with and without them, and 10
// business days from 17 December 2027.
const US_HOLIDAYS = { skipHolidays: true, country: 'US' } as const;
const JANUARY = { start: { year: 2027, month: 1, day: 1 }, end: { year: 2027, month: 1, day: 31 } };
const january = expectAnswer(businessDaysBetween(JANUARY.start, JANUARY.end, { countStartDay: true }));
const januaryWorkdays = expectAnswer(businessDaysBetween(JANUARY.start, JANUARY.end, { ...US_HOLIDAYS, countStartDay: true }));
const DEADLINE = { start: { year: 2027, month: 12, day: 17 }, count: 10 };
const deadline = expectAnswer(addBusinessDays(DEADLINE.start, DEADLINE.count, US_HOLIDAYS));

// The holidays of the year the page is built in and the next, for the page language's country
// (its first region where it has regions). A holiday only one of the years has leaves a blank cell.
const BUILD_YEAR = new Date().getUTCFullYear();
const HOLIDAY_YEARS = [BUILD_YEAR, BUILD_YEAR + 1];

function holidayRows(country: CountryCode, region?: RegionCode) {
  const years = HOLIDAY_YEARS.map((year) => publicHolidays(year, country, region));
  const keys = [...new Set(years.flat().map((holiday) => holiday.key))] as HolidayKey[];
  // In calendar order of each holiday's first appearance.
  const order = (key: HolidayKey) => {
    const holiday = years.flat().find((entry) => entry.key === key)!;
    return holiday.date.month * 100 + holiday.date.day;
  };
  return keys.sort((a, b) => order(a) - order(b)).map((key) => ({ key, years: years.map((list) => list.find((holiday) => holiday.key === key)) }));
}


export default async function BusinessDaysPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await localeParam(params);
  const country = localeHolidayCountry(locale);
  const region = countryRegions(country)?.[0];
  const rows = holidayRows(country, region?.key);
  const countryName = <T text={COUNTRIES[country].label} />;
  // The sources of the holidays shown here (the page language's country) and of the worked
  // examples (US); each country's page lists its own.
  const sources = [...new Set([...COUNTRY_HOLIDAY_SOURCES[country], ...COUNTRY_HOLIDAY_SOURCES.US])];

  return (
    <CalculatorPage
      slug="business-days"
      intro={
        <p>
          <T>
            Count the working days, Monday to Friday, between two dates, or find the date a number of business days away. The public
            holidays of the country you choose are left out unless you turn them off.
          </T>
        </p>
      }
      calculator={<BusinessDaysCalculator />}
      faq={[
        {
          question: <T>What counts as a business day?</T>,
          answer: (
            <p>
              <T>Monday to Friday, less the public holidays of the chosen country that fall on those days when holidays are on. The start date isn&apos;t counted unless you tick it; the end date is.</T>
            </p>
          ),
        },
        {
          question: <T>Which holidays are left out?</T>,
          answer: (
            <>
              <p>
                <T>
                  The public holidays each country&apos;s law sets for the whole country, and for the UK&apos;s nations, Germany&apos;s
                  states and the Australian states of Victoria and Tasmania, those of the region you choose. Holidays declared for one
                  year only, such as an extra bank holiday, and local holidays aren&apos;t included.
                </T>
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <T>United States: the eleven federal holidays. State holidays aren&apos;t included.</T>
                </li>
                <li>
                  <T>Spain, Brazil and Mexico: the national holidays only, without those of the regions, states and towns. Spain&apos;s include Epiphany (6 January): a region may replace it, but every region kept it in 2026 and 2027.</T>
                </li>
                <li>
                  <T>Canada: the ten general holidays of the Canada Labour Code, for federally regulated workplaces. Provincial holidays aren&apos;t included.</T>
                </li>
                <li>
                  <T>Australia: Victoria and Tasmania only, without days the government proclaims or gazettes, Victoria&apos;s Friday before the AFL Grand Final or Tasmania&apos;s local holidays.</T>
                </li>
                <li>
                  <T>India: only the three national holidays, Republic Day, Independence Day and Gandhi Jayanti. Central government offices choose their other holidays state by state.</T>
                </li>
                <li>
                  <T>Germany: the holidays a state&apos;s law sets for the whole state; the holidays all states share unless you pick one. Holidays kept only in some towns, such as Bavaria&apos;s Assumption Day, aren&apos;t included.</T>
                </li>
                <li>
                  <T>Italy: the national holidays, without each town&apos;s patron saint&apos;s day.</T>
                </li>
                <li>
                  <T>Netherlands: the holidays of the general time limits act. No law makes them days off; whether Liberation Day (5 May) is one depends on the collective agreement or employment contract.</T>
                </li>
                <li>
                  <T>Belgium: the ten public holidays, without the community holidays.</T>
                </li>
              </ul>
            </>
          ),
        },
        {
          question: <T>What happens when a holiday falls on a weekend?</T>,
          answer: (
            <>
              <p>
                <T>It depends on the country. The calculator follows these rules and leaves out the day off they give:</T>
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <T>United States: a holiday on a Saturday is observed on the Friday before and one on a Sunday on the Monday after, as for federal employees.</T>
                </li>
                <li>
                  <T>United Kingdom: a substitute weekday becomes a bank holiday, normally the following Monday.</T>
                </li>
                <li>
                  <T>Victoria and Tasmania: when New Year&apos;s Day, Australia Day, Christmas Day or Boxing Day falls on a weekend, the Monday or Tuesday after is a holiday. Anzac Day and the Easter weekend don&apos;t move.</T>
                </li>
                <li>
                  <T>Colombia: ten holidays move to the following Monday when they don&apos;t fall on one, weekends included. Mexico: three holidays are set on Mondays.</T>
                </li>
                <li>
                  <T>Canada: Canada Day on a Sunday is kept on 2 July. For six holidays on a Saturday or Sunday that isn&apos;t a working day, the Labour Code gives the working day immediately before or after without saying which, so the calculator doesn&apos;t add one.</T>
                </li>
                <li>
                  <T>Netherlands: King&apos;s Day moves to 26 April when 27 April is a Sunday.</T>
                </li>
                <li>
                  <T>Belgium: a holiday on a Sunday or a usual day off is replaced by a usual working day, one the sector&apos;s joint committee sets or else the first one after the holiday in the company. That depends on the sector and the company, so the calculator counts only the holiday itself.</T>
                </li>
                <li>
                  <T>Spain: the rest for a national holiday on a Sunday moves to the Monday unless the region adds a holiday of its own instead, so the calculator counts only the national days.</T>
                </li>
                <li>
                  <T>In the other countries the laws give no other day, so a holiday on a weekend doesn&apos;t change the count.</T>
                </li>
              </ul>
            </>
          ),
        },
      ]}
      sources={sources}
    >
      <PageSection id="business-days-countries" title={msg('Working days in {year} by country')} titleVars={{ year: String(WORKING_DAYS_YEAR) }}>
        <p className="text-sm text-muted-foreground">
          <T vars={{ year: String(WORKING_DAYS_YEAR) }}>{'Each month\'s working days in {year}, the holidays with their weekdays, and in Poland the working hours.'}</T>
        </p>
        <CountryLinks href={workingDaysPath} />
      </PageSection>

      <CalculatorSection id="business-days-examples" title={msg('Worked examples')}>
        <p>
          <T>With US federal holidays:</T>
        </p>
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

      <CalculatorSection id="business-days-holidays" title={msg('Public holidays')}>
        <p className="flex items-center gap-2 font-medium text-foreground">
          {region ? <T vars={{ country: countryName, region: <T text={region.label} /> }}>{'{country}: {region}'}</T> : countryName}
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Holiday</T>
              </TableHead>
              {HOLIDAY_YEARS.map((year) => (
                <TableHead key={year} className={TABLE_CELL_CLASS}>
                  {year}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className={`${TABLE_CELL_CLASS} font-medium text-foreground`}>
                  <T text={HOLIDAY_NAMES[row.key]} />
                </TableCell>
                {row.years.map((holiday, index) => (
                  <TableCell key={HOLIDAY_YEARS[index]} className={TABLE_CELL_CLASS}>
                    {holiday ? <HolidayDate holiday={holiday} short /> : '–'}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p>
          <T>
            Where a holiday on a weekend moves to a weekday, the table shows the day off, with the holiday&apos;s own date under it. Pick
            another country in the calculator to count with its holidays.
          </T>
        </p>
      </CalculatorSection>
    </CalculatorPage>
  );
}
