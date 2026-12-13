import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { N, T } from '@/i18n/components';
import { LOCALE_INFO, type Locale } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';
import { getI18n, localeParam } from '@/i18n/server';
import { capitalize } from '@/i18n/unit-names';
import { msg } from '@/i18n/translate';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalculatorPage, CalculatorSection, PageSection, Strong, TABLE_CELL_CLASS } from '@/components/calculators/calculator-page';
import { BusinessDaysCalculator } from '@/components/calculators/business-days-calculator';
import { Count, HolidayDate, LongDate } from '@/components/calculators/time-ui';
import { WorkingDaysCountryLinks } from '@/components/calculators/working-days-links';
import { formatPlain } from '@/lib/calculators/format';
import { HOLIDAY_NAMES, countryRegions } from '@/lib/calculators/holidays';
import { isWeekendDay, toDayNumber, weekdayOf } from '@/lib/calculators/calendar';
import { COUNTRY_HOLIDAY_SOURCES, PL_LABOUR_CODE_WORKING_TIME } from '@/lib/calculators/sources';
import {
  COUNTRY_RULES,
  IN_COUNTRY,
  NO_WEEKEND_RULE,
  WORKING_DAYS_PAGES,
  WORKING_DAYS_YEAR,
  busiestAndQuietestMonths,
  getWorkingDaysPage,
  workingDaysInRegion,
  workingDaysInYear,
  type WorkingDaysSpan,
} from '@/lib/calculators/working-days';

// The business days calculator for one country (/calculators/business-days/poland), everything
// about it on one page: the calculator set to the whole year, working days by month and quarter,
// for Poland the working time, the holidays with their weekdays and only the country's sources.
// Picking another country in the calculator opens its page. Built in every language; indexed in
// English and the country's language.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return WORKING_DAYS_PAGES.map(({ slug }) => ({ locale: params.locale, country: slug }));
}

type PageProps = { params: Promise<{ locale: string; country: string }> };

const SATURDAY = 6;

/** Month names in the page's language, January first, as a table heading would write them. */
const monthNames = (locale: Locale) => {
  const format = new Intl.DateTimeFormat(LOCALE_INFO[locale].intlLocale, { month: 'long', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, index) => format.format(new Date(Date.UTC(2000, index, 1))));
};

const plain = (count: number) => formatPlain(count, 12);

async function describe(params: PageProps['params']) {
  const { country: slug } = await params;
  const locale = await localeParam(params);
  const page = getWorkingDaysPage(slug);
  if (!page) return null;
  const { t, numbers } = await getI18n(locale);
  const summary = workingDaysInYear(WORKING_DAYS_YEAR, page.country);
  return { locale, page, summary, t, numbers, inCountry: t(IN_COUNTRY[page.country]) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const facts = await describe(params);
  if (!facts) return {};
  const { locale, page, summary, t, numbers, inCountry } = facts;
  // Counts in the page's number format; the year is never grouped ("2027", not "2 027").
  const vars = {
    year: String(WORKING_DAYS_YEAR),
    inCountry,
    days: numbers(plain(summary.total.workingDays)),
    hours: numbers(plain(summary.total.hours ?? 0)),
  };
  const text =
    summary.total.hours === undefined
      ? {
          title: t('Working days {year} {inCountry}: {days} days, by month', vars),
          description: t(
            '{year} {inCountry}: {days} working days, Monday to Friday less public holidays. Working days by month and quarter, every holiday with its weekday, and a calculator for any dates.',
            vars,
          ),
        }
      : {
          title: t('Working days and hours {year} {inCountry}: {days} days, {hours} hours', vars),
          description: t(
            '{year} {inCountry}: {days} working days and {hours} hours of full-time working time. By month and quarter, with every holiday, its weekday and the Saturday holidays that lower the hours.',
            vars,
          ),
        };
  return pageMetadata(locale, page.path, text);
}


function SpanRow({ label, span, strong = false }: { label: React.ReactNode; span: WorkingDaysSpan; strong?: boolean }) {
  const weight = strong ? 'font-semibold text-foreground' : '';
  return (
    <TableRow className={strong ? 'bg-muted/40' : undefined}>
      <TableCell className={`${TABLE_CELL_CLASS} font-medium text-foreground`}>{label}</TableCell>
      <TableCell className={`${TABLE_CELL_CLASS} tabular-nums ${weight}`}>{span.workingDays}</TableCell>
      <TableCell className={`${TABLE_CELL_CLASS} tabular-nums ${weight}`}>{span.holidaysOnWeekdays}</TableCell>
      {span.hours !== undefined && (
        <TableCell className={`${TABLE_CELL_CLASS} tabular-nums ${weight}`}>
          <N>{plain(span.hours)}</N>
        </TableCell>
      )}
    </TableRow>
  );
}

export default async function WorkingDaysPage({ params }: PageProps) {
  const facts = await describe(params);
  if (!facts) notFound();
  const { locale, page, summary, inCountry } = facts;
  const { country } = page;
  const year = WORKING_DAYS_YEAR;
  const months = monthNames(locale);
  // Poland only: the Labour Code's working time.
  const totalHours = summary.total.hours;
  const hasHours = totalHours !== undefined;
  const regions = countryRegions(country);
  const region = regions?.[0];
  const { most, fewest } = busiestAndQuietestMonths(summary);
  // "March, April and June": every month of a tie, in the page's language.
  const monthList = (numbers: number[]) =>
    new Intl.ListFormat(LOCALE_INFO[locale].intlLocale, { type: 'conjunction' }).format(numbers.map((month) => months[month - 1]));
  const saturdayHolidays = summary.holidays.filter((holiday) => weekdayOf(holiday.observed) === SATURDAY);
  // The month the working time example uses: the first with a Saturday holiday, else January.
  const exampleMonth = saturdayHolidays[0]?.observed.month ?? 1;
  const example = summary.months[exampleMonth - 1];
  const yearText = String(year);
  const sources = [...(hasHours ? [PL_LABOUR_CODE_WORKING_TIME] : []), ...COUNTRY_HOLIDAY_SOURCES[country]];

  const days = (count: number) => <Count unit="workingDays" count={count} />;
  const hours = (count: number) => <Count unit="hours" count={count} />;

  const faq = [
    {
      question: <T vars={{ year: yearText, inCountry }}>{'How many working days are there {inCountry} in {year}?'}</T>,
      answer: (
        <p>
          <T
            vars={{
              days: days(summary.total.workingDays),
              year: yearText,
              weekdays: <Count unit="days" count={summary.weekdays} />,
              holidays: <Count unit="days" count={summary.total.holidaysOnWeekdays} />,
            }}
          >
            {'{days}: {year} has {weekdays} from Monday to Friday, and public holidays take {holidays} of them.'}
          </T>
        </p>
      ),
    },
    {
      question: <T vars={{ year: yearText }}>{'Which month of {year} has the most working days?'}</T>,
      answer: (
        <p>
          <T
            vars={{
              most: monthList(most),
              mostDays: days(summary.months[most[0] - 1].workingDays),
              fewest: monthList(fewest),
              fewestDays: days(summary.months[fewest[0] - 1].workingDays),
            }}
          >
            {'Most working days: {most} ({mostDays}). Fewest: {fewest} ({fewestDays}).'}
          </T>
        </p>
      ),
    },
    {
      question: <T>Which holidays are counted?</T>,
      answer: (
        <p>
          <T text={COUNTRY_RULES[country].holidays} />
        </p>
      ),
    },
    // Poland answers this for Saturdays below, with the working time.
    ...(hasHours
      ? []
      : [
          {
            question: <T>What happens when a holiday falls on a weekend?</T>,
            answer: (
              <p>
                <T text={COUNTRY_RULES[country].weekend ?? NO_WEEKEND_RULE} />
              </p>
            ),
          },
        ]),
    ...(hasHours
      ? [
          {
            question: <T vars={{ year: yearText }}>{'What is the full-time working time in {year}?'}</T>,
            answer: (
              <p>
                <T vars={{ hours: hours(totalHours), days: days(summary.total.workingDays) }}>
                  {'{hours}, for {days}. The Labour Code counts 40 hours for each full week and 8 hours for each remaining day from Monday to Friday, then takes off 8 hours for every holiday that doesn\'t fall on a Sunday.'}
                </T>
              </p>
            ),
          },
          {
            question: <T>What happens when a holiday falls on a Saturday?</T>,
            answer: (
              <p>
                <T>
                  It lowers the working time by 8 hours (Labour Code, art. 130 § 2), as a holiday on a weekday does. So a month with a
                  holiday on a Saturday has fewer working hours than its working days times 8.
                </T>{' '}
                {saturdayHolidays.length > 0 && (
                  <T
                    vars={{
                      year: yearText,
                      dates: (
                        <>
                          {saturdayHolidays.map((holiday, index) => (
                            <React.Fragment key={holiday.key}>
                              {index > 0 && ', '}
                              <LongDate date={holiday.observed} />
                            </React.Fragment>
                          ))}
                        </>
                      ),
                    }}
                  >
                    {'In {year}: {dates}.'}
                  </T>
                )}
              </p>
            ),
          },
        ]
      : []),
  ];

  return (
    <CalculatorPage
      slug="business-days"
      subpage={{
        title: hasHours ? msg('Working days and hours {year} {inCountry}') : msg('Working days {year} {inCountry}'),
        vars: { year: yearText, inCountry },
        path: page.path,
      }}
      intro={
        <>
          <p>
            <T
              vars={{
                year: yearText,
                inCountry,
                days: <Strong>{days(summary.total.workingDays)}</Strong>,
                holidays: <Count unit="days" count={summary.total.holidaysOnWeekdays} />,
              }}
            >
              {'{year} {inCountry}: {days}, Monday to Friday less the {holidays} of public holidays that fall on them.'}
            </T>
            {hasHours && (
              <>
                {' '}
                <T vars={{ hours: <Strong>{hours(totalHours)}</Strong> }}>{'Full-time working time is {hours}.'}</T>
              </>
            )}
          </p>
          {region && (
            <p className="text-sm">
              {/* Germany's first region is the holidays every state shares, not a place. */}
              {region.key === 'de-all' ? (
                <T>With the holidays every state shares; each state is compared below.</T>
              ) : (
                <T vars={{ region: <T text={region.label} /> }}>{'With the holidays of {region}; the other regions are compared below.'}</T>
              )}
            </p>
          )}
        </>
      }
      calculator={<BusinessDaysCalculator preset={{ start: `${year}-01-01`, end: `${year}-12-31`, country }} />}
      faq={faq}
      sources={sources}
    >
      <PageSection id="working-days-months" title={msg('Working days by month')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Month</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Working days</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Holidays on weekdays</T>
              </TableHead>
              {hasHours && (
                <TableHead className={TABLE_CELL_CLASS}>
                  <T>Working hours</T>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.quarters.map((quarter, index) => (
              <React.Fragment key={index}>
                {summary.months.slice(index * 3, index * 3 + 3).map((month, offset) => (
                  <SpanRow key={offset} label={capitalize(months[index * 3 + offset])} span={month} />
                ))}
                <SpanRow label={<T vars={{ number: String(index + 1) }}>{'Quarter {number}'}</T>} span={quarter} strong />
              </React.Fragment>
            ))}
            <SpanRow label={<T vars={{ year: yearText }}>{'Year {year}'}</T>} span={summary.total} strong />
          </TableBody>
        </Table>
        <p className="text-sm text-muted-foreground">
          <T>Working days are Monday to Friday, less the public holidays that fall on them.</T>
        </p>
      </PageSection>

      {hasHours && (
        <CalculatorSection id="working-days-hours" title={msg('How the working time is counted')}>
          <p>
            <T>
              The Labour Code (art. 129 § 1) sets full-time work at 8 hours a day and 40 hours a week on average. For a settlement period,
              such as a month, art. 130 counts 40 hours for each full week, adds 8 hours for each remaining day from Monday to Friday, and
              takes off 8 hours for every holiday that doesn&apos;t fall on a Sunday.
            </T>
          </p>
          {example.hours !== undefined && (
            <p>
              <T
                vars={{
                  month: months[exampleMonth - 1],
                  year: yearText,
                  days: days(example.workingDays),
                  plain: <N>{plain(example.workingDays * 8)}</N>,
                  hours: <Strong>{hours(example.hours)}</Strong>,
                }}
              >
                {'In {month} {year}: {days}, which would be {plain} hours at 8 a day, but the working time is {hours}.'}
              </T>
            </p>
          )}
        </CalculatorSection>
      )}

      <CalculatorSection id="working-days-holidays" title={msg('Public holidays')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Holiday</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Date</T>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.holidays.map((holiday) => (
              <TableRow key={`${holiday.key}-${holiday.date.year}`}>
                {/* Names, some the same as in English (Corpus Christi): not machine-translated again. */}
                <TableCell translate="no" className={`${TABLE_CELL_CLASS} font-medium text-foreground`}>
                  <T text={HOLIDAY_NAMES[holiday.key]} />
                </TableCell>
                <TableCell className={TABLE_CELL_CLASS}>
                  <HolidayDate holiday={holiday} />
                  {isWeekendDay(toDayNumber(holiday.observed)) && (
                    <span className="block text-xs">
                      {hasHours && weekdayOf(holiday.observed) === SATURDAY ? (
                        <T>On a Saturday: not a working day, but it lowers the working time by 8 hours.</T>
                      ) : (
                        <T>On a weekend: no working day is lost.</T>
                      )}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CalculatorSection>

      {regions && (
        <PageSection id="working-days-regions" title={msg('Working days by region')}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className={TABLE_CELL_CLASS}>
                  <T>Region</T>
                </TableHead>
                <TableHead className={TABLE_CELL_CLASS}>
                  <T vars={{ year: yearText }}>{'Working days in {year}'}</T>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regions.map((entry) => (
                <TableRow key={entry.key}>
                  <TableCell translate="no" className={`${TABLE_CELL_CLASS} font-medium text-foreground`}>
                    <T text={entry.label} />
                  </TableCell>
                  <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{workingDaysInRegion(year, country, entry.key)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-sm text-muted-foreground">
            <T>Pick a region in the calculator above to count with its holidays.</T>
          </p>
        </PageSection>
      )}

      <PageSection id="working-days-countries" title={msg('Other countries')}>
        <WorkingDaysCountryLinks except={country} />
      </PageSection>
    </CalculatorPage>
  );
}
