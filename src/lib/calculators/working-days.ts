import { msg } from '@/i18n/translate';
import { businessDaysBetween, weekdaysBetween } from './business-days';
import { daysInMonth, toDayNumber, weekdayOf, type CalendarDate, type Weekday } from './calendar';
import { expectAnswer } from './electrical';
import { COUNTRY_CODES, countryRegions, publicHolidays, type CountryCode, type Holiday, type RegionCode } from './holidays';

// The working days pages, one per country (/calculators/business-days/poland): a year's working
// days in the country, Monday to Friday less its public holidays (holidays.ts), by month and quarter, and for
// Poland the full-time working time of the Labour Code, art. 130.

/** The year the country pages show, the one being planned for. The URL has no year, so moving it on keeps the pages. */
export const WORKING_DAYS_YEAR = 2027;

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

/**
 * Each country's rules for its page's FAQ, from its sources (sources.ts): which holidays the
 * calculator counts, and what a holiday on a weekend does (none: the law gives no other day).
 */
export const COUNTRY_RULES: Record<CountryCode, { holidays: string; weekend?: string }> = {
  US: {
    holidays: msg('The eleven federal holidays (5 U.S. Code § 6103). State holidays aren\'t included.'),
    weekend: msg('A holiday on a Saturday is observed on the Friday before and one on a Sunday on the Monday after, as for federal employees.'),
  },
  GB: {
    holidays: msg(
      'The bank holidays of England and Wales, which this page counts; Scotland and Northern Ireland are in the regions table and the calculator. Bank holidays declared for one year only aren\'t included.',
    ),
    weekend: msg('A substitute weekday becomes a bank holiday, normally the following Monday.'),
  },
  PL: {
    holidays: msg('The days free from work of the Act of 18 January 1951. Easter Sunday and Pentecost Sunday always fall on a Sunday, so they never take a working day.'),
  },
  FR: {
    holidays: msg('The eleven public holidays of the Labour Code (art. L3133-1). The extra days of Alsace-Moselle (Good Friday and 26 December) and of the overseas departments aren\'t included.'),
    weekend: msg('A holiday on a day not usually worked, such as a Sunday, gives no extra day off.'),
  },
  ES: {
    holidays: msg(
      'The national holidays no region can replace, and Epiphany (6 January): a region may replace it, but every region kept it in 2026 and 2027. Regional and local holidays aren\'t included.',
    ),
    weekend: msg('The rest for a national holiday on a Sunday moves to the Monday unless the region adds a holiday of its own instead, so the calculator counts only the national days.'),
  },
  MX: {
    holidays: msg('The mandatory rest days of the Federal Labour Law (art. 74), with 1 October every six years for the transfer of the Federal Executive Power. Election days aren\'t included.'),
    weekend: msg('Three holidays are always on a Monday, in February, March and November. For the others the law gives no other day, so one on a weekend doesn\'t change the count.'),
  },
  CO: {
    holidays: msg('The holidays of Ley 51 de 1983, the Ley Emiliani.'),
    weekend: msg('Ten holidays move to the following Monday when they don\'t fall on one, weekends included. The holiday table shows the Monday, with the holiday\'s own date under it.'),
  },
  BR: {
    holidays: msg('The national holidays the federal government lists, Good Friday among them. Carnival is an optional day (ponto facultativo), not a holiday; state and municipal holidays aren\'t included.'),
  },
  PT: {
    holidays: msg('The mandatory holidays of the Labour Code (art. 234). Municipal holidays aren\'t included.'),
  },
  CA: {
    holidays: msg('The ten general holidays of the Canada Labour Code, for federally regulated workplaces. Provincial holidays aren\'t included.'),
    weekend: msg(
      'Canada Day on a Sunday is kept on 2 July. For six holidays on a Saturday or Sunday that isn\'t a working day, the Labour Code gives the working day immediately before or after without saying which, so the calculator doesn\'t add one.',
    ),
  },
  AU: {
    holidays: msg(
      'The holidays of Victoria, which this page counts, and Tasmania, in the regions table and the calculator; the other states aren\'t included. Days the government proclaims or gazettes, Victoria\'s Friday before the AFL Grand Final and Tasmania\'s local holidays are left out.',
    ),
    weekend: msg('When New Year\'s Day, Australia Day, Christmas Day or Boxing Day falls on a weekend, the Monday or Tuesday after is a holiday. Anzac Day and the Easter weekend don\'t move.'),
  },
  IN: {
    holidays: msg('Only the three national holidays, Republic Day, Independence Day and Gandhi Jayanti. Central government offices choose their other holidays state by state.'),
  },
  DE: {
    holidays: msg(
      'The holidays a state\'s law sets for the whole state. This page counts the holidays every state shares; each state is in the regions table and the calculator. Holidays kept only in some towns, such as Bavaria\'s Assumption Day, aren\'t included.',
    ),
  },
  IT: {
    holidays: msg('The national holidays, without each town\'s patron saint\'s day.'),
  },
  NL: {
    holidays: msg('The holidays of the general time limits act. No law makes them days off; whether Liberation Day (5 May) is one depends on the collective agreement or employment contract.'),
    weekend: msg('King\'s Day moves to 26 April when 27 April is a Sunday. For the other holidays the law gives no other day.'),
  },
  BE: {
    holidays: msg('The ten public holidays, without the community holidays.'),
    weekend: msg(
      'A holiday on a Sunday or a usual day off is replaced by a usual working day, one the sector\'s joint committee sets or else the first one after the holiday in the company. That depends on the sector and the company, so the calculator counts only the holiday itself.',
    ),
  },
};

/** The weekend answer for a country whose law gives no other day. */
export const NO_WEEKEND_RULE = msg('The law gives no other day, so a holiday on a weekend doesn\'t change the count.');

export const workingDaysPath = (country: CountryCode) => `/calculators/business-days/${COUNTRY_SLUGS[country]}`;

export type WorkingDaysPage = { country: CountryCode; slug: string; path: string };

export const WORKING_DAYS_PAGES: WorkingDaysPage[] = COUNTRY_CODES.map((country) => ({ country, slug: COUNTRY_SLUGS[country], path: workingDaysPath(country) }));

export const getWorkingDaysPage = (slug: string): WorkingDaysPage | undefined => WORKING_DAYS_PAGES.find((page) => page.slug === slug);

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

/** The months with the most and the fewest working days, 1 to 12, every month of a tie. */
export function busiestAndQuietestMonths(summary: WorkingDaysYearSummary): { most: number[]; fewest: number[] } {
  const counts = summary.months.map((month) => month.workingDays);
  const monthsWith = (count: number) => counts.flatMap((each, index) => (each === count ? [index + 1] : []));
  return { most: monthsWith(Math.max(...counts)), fewest: monthsWith(Math.min(...counts)) };
}
