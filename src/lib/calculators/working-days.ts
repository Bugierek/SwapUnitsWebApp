import { msg } from '@/i18n/translate';
import { businessDaysBetween, weekdaysBetween } from './business-days';
import { daysInMonth, toDayNumber, weekdayOf, type CalendarDate, type Weekday } from './calendar';
import { expectAnswer } from './electrical';
import { COUNTRY_CODES, countryRegions, publicHolidays, type CountryCode, type Holiday, type RegionCode } from './holidays';

// The working days pages (/calculators/business-days/2027/poland): a year's working days in one
// country, Monday to Friday less its public holidays (holidays.ts), by month and quarter, and for
// Poland the full-time working time of the Labour Code, art. 130.

export const WORKING_DAYS_YEARS: readonly number[] = [2027];

/** URL slugs (English, as all slugs). */
const COUNTRY_SLUGS: Record<CountryCode, string> = {
  US: 'united-states',
  GB: 'united-kingdom',
  PL: 'poland',
  FR: 'france',
  ES: 'spain',
  MX: 'mexico',
  CO: 'colombia',
  BR: 'brazil',
  PT: 'portugal',
  CA: 'canada',
  AU: 'australia',
  IN: 'india',
  DE: 'germany',
  IT: 'italy',
  NL: 'netherlands',
  BE: 'belgium',
};

/** "in Poland": the country in the page titles, so each language can inflect it. */
export const IN_COUNTRY: Record<CountryCode, string> = {
  US: msg('in the United States'),
  GB: msg('in the United Kingdom'),
  PL: msg('in Poland'),
  FR: msg('in France'),
  ES: msg('in Spain'),
  MX: msg('in Mexico'),
  CO: msg('in Colombia'),
  BR: msg('in Brazil'),
  PT: msg('in Portugal'),
  CA: msg('in Canada'),
  AU: msg('in Australia'),
  IN: msg('in India'),
  DE: msg('in Germany'),
  IT: msg('in Italy'),
  NL: msg('in the Netherlands'),
  BE: msg('in Belgium'),
};

export const workingDaysPath = (year: number, country: CountryCode) => `/calculators/business-days/${year}/${COUNTRY_SLUGS[country]}`;

export type WorkingDaysPage = { year: number; country: CountryCode; slug: string; path: string };

export const WORKING_DAYS_PAGES: WorkingDaysPage[] = WORKING_DAYS_YEARS.flatMap((year) =>
  COUNTRY_CODES.map((country) => ({ year, country, slug: COUNTRY_SLUGS[country], path: workingDaysPath(year, country) })),
);

export const getWorkingDaysPage = (year: string, slug: string): WorkingDaysPage | undefined =>
  WORKING_DAYS_PAGES.find((page) => String(page.year) === year && page.slug === slug);

// Poland's full-time working time (Kodeks pracy art. 129 § 1): 8 hours a day.
const HOURS_PER_DAY = 8;
const SUNDAY: Weekday = 0;

/**
 * Art. 130 § 1 and § 2 for first..last: 40 hours per full week plus 8 hours per remaining day Monday
 * to Friday (any 7 days in a row hold 5 of them, so 8 hours per day Monday to Friday), less 8 hours
 * for each holiday not on a Sunday.
 */
export function polishWorkingHours(first: CalendarDate, last: CalendarDate, holidays: readonly Holiday[]): number {
  const start = toDayNumber(first);
  const end = toDayNumber(last);
  const lowering = holidays.filter((holiday) => {
    const day = toDayNumber(holiday.date);
    return day >= start && day <= end && weekdayOf(holiday.date) !== SUNDAY;
  }).length;
  return HOURS_PER_DAY * (weekdaysBetween(start, end) - lowering);
}

export type WorkingDaysSpan = {
  workingDays: number;
  /** Public holidays observed on a weekday in the span. */
  holidaysOnWeekdays: number;
  /** Poland only: the full-time working time in hours. */
  hours?: number;
};

export type WorkingDaysYearSummary = {
  months: WorkingDaysSpan[];
  quarters: WorkingDaysSpan[];
  total: WorkingDaysSpan;
  /** The public holidays observed in the year (with one of the next year's observed early), by observed date. */
  holidays: Holiday[];
  /** Monday-to-Friday days, holidays included. */
  weekdays: number;
};

const span = (from: CalendarDate, to: CalendarDate, country: CountryCode, region: RegionCode | undefined, holidays: Holiday[]): WorkingDaysSpan => {
  const result = expectAnswer(businessDaysBetween(from, to, { skipHolidays: true, country, region, countStartDay: true }));
  return {
    workingDays: result.businessDays,
    holidaysOnWeekdays: result.holidays.length,
    ...(country === 'PL' ? { hours: polishWorkingHours(from, to, holidays) } : {}),
  };
};

const sum = (spans: WorkingDaysSpan[]): WorkingDaysSpan => ({
  workingDays: spans.reduce((total, item) => total + item.workingDays, 0),
  holidaysOnWeekdays: spans.reduce((total, item) => total + item.holidaysOnWeekdays, 0),
  ...(spans[0].hours === undefined ? {} : { hours: spans.reduce((total, item) => total + (item.hours ?? 0), 0) }),
});

/** A year's working days in a country (its first region when it has regions and none is given). */
export function workingDaysInYear(year: number, country: CountryCode, region?: RegionCode): WorkingDaysYearSummary {
  const chosenRegion = region ?? countryRegions(country)?.[0].key;
  const holidays = publicHolidays(year, country, chosenRegion);
  const observed = [year - 1, year, year + 1]
    .flatMap((each) => publicHolidays(each, country, chosenRegion))
    .filter((holiday) => holiday.observed.year === year)
    .sort((a, b) => toDayNumber(a.observed) - toDayNumber(b.observed));
  const months = Array.from({ length: 12 }, (_, index) =>
    span({ year, month: index + 1, day: 1 }, { year, month: index + 1, day: daysInMonth(year, index + 1) }, country, chosenRegion, holidays),
  );
  const quarters = [0, 3, 6, 9].map((first) => sum(months.slice(first, first + 3)));
  return {
    months,
    quarters,
    total: sum(months),
    holidays: observed,
    weekdays: weekdaysBetween(toDayNumber({ year, month: 1, day: 1 }), toDayNumber({ year, month: 12, day: 31 })),
  };
}

/** A year's working days in one region (or the whole country), for the regions table. */
export const workingDaysInRegion = (year: number, country: CountryCode, region: RegionCode): number =>
  expectAnswer(businessDaysBetween({ year, month: 1, day: 1 }, { year, month: 12, day: 31 }, { skipHolidays: true, country, region, countStartDay: true }))
    .businessDays;

/** The months with the most and the fewest working days (the first of each when tied), 1 to 12. */
export function busiestAndQuietestMonths(summary: WorkingDaysYearSummary): { most: number; fewest: number } {
  const counts = summary.months.map((month) => month.workingDays);
  return { most: counts.indexOf(Math.max(...counts)) + 1, fewest: counts.indexOf(Math.min(...counts)) + 1 };
}
