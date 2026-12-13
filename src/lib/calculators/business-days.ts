import { msg } from '@/i18n/translate';
import { fromDayNumber, isWeekendDay, toDayNumber, type CalendarDate } from './calendar';
import { refuse, type Refusal } from './electrical';
import { holidayCalendar, publicHolidays, type CountryCode, type Holiday, type RegionCode } from './holidays';
import { DAYS_PER_WEEK, inRange, type DateResult } from './time';

// Business days for the business days calculator: Monday to Friday, less a country's public
// holidays (holidays.ts). Apart from time.ts so the other time calculators don't load the holidays.

export type HolidayOptions = {
  skipHolidays?: boolean;
  /** Whose public holidays: the United States when not given. */
  country?: CountryCode;
  /** For a country with regions: its first region when not given. */
  region?: RegionCode;
};

/** Observed holidays on weekdays by day number, for the years around a range. */
const holidaysByDay = (fromYear: number, toYear: number, options: HolidayOptions): Map<number, Holiday> => {
  const map = new Map<number, Holiday>();
  for (let year = fromYear - 1; year <= toYear + 1; year += 1) {
    publicHolidays(year, options.country, options.region).forEach((holiday) => {
      const day = toDayNumber(holiday.observed);
      if (!isWeekendDay(day) && !map.has(day)) map.set(day, holiday);
    });
  }
  return map;
};

/** Monday to Friday among the days numbered first..last (inclusive). */
export const weekdaysBetween = (first: number, last: number): number => {
  if (last < first) return 0;
  const total = last - first + 1;
  let count = Math.floor(total / DAYS_PER_WEEK) * 5;
  for (let day = first + Math.floor(total / DAYS_PER_WEEK) * DAYS_PER_WEEK; day <= last; day += 1) {
    if (!isWeekendDay(day)) count += 1;
  }
  return count;
};

const holidayRefusal = (from: CalendarDate, options: HolidayOptions): Refusal | null => {
  const calendar = holidayCalendar(options.country, options.region);
  return options.skipHolidays && from.year < calendar.fromYear
    ? refuse(msg('These holidays are counted from {year}. Turn them off for earlier dates.'), { year: String(calendar.fromYear) })
    : null;
};

export type BusinessDaysResult = {
  ok: true;
  reversed: boolean;
  businessDays: number;
  calendarDays: number;
  weekendDays: number;
  /** The observed holidays that fell on weekdays in the range, in date order. */
  holidays: Holiday[];
};

/**
 * Monday-to-Friday days from `start` to `end`: the days after the start up to and including the
 * end, or from the start itself with `countStartDay`, leaving out the country's observed public
 * holidays with `skipHolidays`.
 */
export function businessDaysBetween(
  start: CalendarDate | null,
  end: CalendarDate | null,
  options: HolidayOptions & { countStartDay?: boolean } = {},
): BusinessDaysResult | Refusal {
  if (!start || !end) return refuse(msg('Enter both dates.'));
  const reversed = toDayNumber(end) < toDayNumber(start);
  const [from, to] = reversed ? [end, start] : [start, end];
  const refusal = holidayRefusal(from, options);
  if (refusal) return refusal;
  const first = toDayNumber(from) + (options.countStartDay ? 0 : 1);
  const last = toDayNumber(to);
  const weekdays = weekdaysBetween(first, last);
  const holidays = options.skipHolidays
    ? [...holidaysByDay(from.year, to.year, options).entries()]
        .filter(([day]) => day >= first && day <= last)
        .sort(([a], [b]) => a - b)
        .map(([, holiday]) => holiday)
    : [];
  const calendarDays = Math.max(last - first + 1, 0);
  return {
    ok: true,
    reversed,
    businessDays: weekdays - holidays.length,
    calendarDays,
    weekendDays: calendarDays - weekdays,
    holidays,
  };
}

const MAX_BUSINESS_DAYS = 100_000;

/** The date `count` business days after `start` (before it, for a negative count). */
export function addBusinessDays(start: CalendarDate | null, count: number | null, options: HolidayOptions = {}): DateResult | Refusal {
  if (!start) return refuse(msg('Enter a date.'));
  if (count === null || !Number.isInteger(count)) return refuse(msg('Enter a whole number of business days.'));
  if (Math.abs(count) > MAX_BUSINESS_DAYS) return refuse(msg('Enter at most 100,000 business days.'));
  const step = count < 0 ? -1 : 1;
  // Five business days a week, so the result is within count × 7/5 days plus the holidays.
  const reach = Math.ceil((Math.abs(count) * DAYS_PER_WEEK) / 5) + 30;
  const edge = fromDayNumber(toDayNumber(start) + step * reach);
  const [low, high] = step > 0 ? [start, edge] : [edge, start];
  const refusal = holidayRefusal(low, options);
  if (refusal) return refusal;
  const holidays = options.skipHolidays ? holidaysByDay(low.year, high.year, options) : new Map<number, Holiday>();
  let day = toDayNumber(start);
  let left = Math.abs(count);
  while (left > 0) {
    day += step;
    if (!isWeekendDay(day) && !holidays.has(day)) left -= 1;
  }
  const date = fromDayNumber(day);
  if (!inRange(date)) return refuse(msg('The result is outside the years 1 to 9999.'));
  return { ok: true, date, clamped: false, dayCount: day - toDayNumber(start) };
}
