import { msg } from '@/i18n/translate';
import { refuse, type Refusal } from './electrical';

// Dates and clock times for the time and date calculators. Dates are calendar dates in the
// Gregorian calendar, counted as whole days (day numbers from 1 January 1970, as Date.UTC counts
// them), so no time zone or daylight saving change moves them. Clock times are seconds since
// midnight. A minute is 60 s, an hour 3,600 s and a day 86,400 s (SI Brochure, Table 8); a week
// is 7 days. The leap-year rule is the US Naval Observatory's; the overtime rule the US Department
// of Labor's (FLSA: over 40 hours in a workweek, at not less than one and a half times the
// rate); the holidays 5 U.S.C. 6103, with Executive Order 11582's Sunday rule.

export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 86_400;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = SECONDS_PER_DAY * 1000;

const MIN_YEAR = 1;
const MAX_YEAR = 9999;

export type CalendarDate = { year: number; month: number; day: number };
/** 0 is Sunday, 6 Saturday (as Date.getUTCDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// ——— The calendar ———

/** Divisible by 4, except century years not divisible by 400: 1900 and 2100 aren't leap years, 2000 is. */
export const isLeapYear = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const daysInMonth = (year: number, month: number): number => (month === 2 && isLeapYear(year) ? 29 : MONTH_DAYS[month - 1]);

/** Days since 1 January 1970 (negative before it). */
export const toDayNumber = ({ year, month, day }: CalendarDate): number => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return Math.round(date.getTime() / MS_PER_DAY);
};

export const fromDayNumber = (dayNumber: number): CalendarDate => {
  const date = new Date(dayNumber * MS_PER_DAY);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
};

// Day 0, 1 January 1970, was a Thursday.
const weekdayOfDay = (dayNumber: number): Weekday => ((((dayNumber + 4) % 7) + 7) % 7) as Weekday;
export const weekdayOf = (date: CalendarDate): Weekday => weekdayOfDay(toDayNumber(date));

const inRange = (date: CalendarDate) => date.year >= MIN_YEAR && date.year <= MAX_YEAR;

/** "2026-12-10", as a date field gives it; null for anything else or a day the month doesn't have. */
export const parseIsoDate = (text: string): CalendarDate | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < MIN_YEAR || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
};

const pad = (value: number, width = 2) => String(value).padStart(width, '0');
export const toIsoDate = ({ year, month, day }: CalendarDate): string => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

/** The date as a JavaScript Date at midnight UTC, for Intl.DateTimeFormat with timeZone 'UTC'. */
export const toUtcDate = (date: CalendarDate): Date => new Date(toDayNumber(date) * MS_PER_DAY);

/**
 * A whole number of months later (or earlier, for a negative count). A day the target month lacks
 * becomes its last day: 31 January plus one month is 28 February (29 in a leap year), and someone
 * born on 29 February has a birthday on 28 February in other years.
 */
export const addMonths = (date: CalendarDate, months: number): { date: CalendarDate; clamped: boolean } => {
  const total = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12 + 1;
  const lastDay = daysInMonth(year, month);
  return { date: { year, month, day: Math.min(date.day, lastDay) }, clamped: date.day > lastDay };
};

const addDays = (date: CalendarDate, days: number): CalendarDate => fromDayNumber(toDayNumber(date) + days);

/** Whole years, months and days from `start` to a later `end`, counting months as addMonths does. */
const calendarDifference = (start: CalendarDate, end: CalendarDate): { years: number; months: number; days: number; totalMonths: number } => {
  const endDay = toDayNumber(end);
  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  if (toDayNumber(addMonths(start, totalMonths).date) > endDay) totalMonths -= 1;
  const days = endDay - toDayNumber(addMonths(start, totalMonths).date);
  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12, days, totalMonths };
};

// ——— Date calculator ———

export type DateOffset = { years: number; months: number; weeks: number; days: number };

export type DateResult = { ok: true; date: CalendarDate; clamped: boolean; dayCount: number };

/** `start` plus (or, with direction -1, minus) years and months first, then weeks and days. */
export function addToDate(start: CalendarDate | null, offset: Partial<Record<keyof DateOffset, number | null>>, direction: 1 | -1 = 1): DateResult | Refusal {
  if (!start) return refuse(msg('Enter a date.'));
  const values = { years: offset.years ?? 0, months: offset.months ?? 0, weeks: offset.weeks ?? 0, days: offset.days ?? 0 };
  if (Object.values(values).some((value) => !Number.isInteger(value))) return refuse(msg('Use whole numbers of years, months, weeks and days.'));
  const moved = addMonths(start, direction * (values.years * 12 + values.months));
  const date = addDays(moved.date, direction * (values.weeks * DAYS_PER_WEEK + values.days));
  if (!inRange(date)) return refuse(msg('The result is outside the years 1 to 9999.'));
  return { ok: true, date, clamped: moved.clamped, dayCount: toDayNumber(date) - toDayNumber(start) };
}

// ——— Days between dates ———

export type DaysBetweenResult = {
  ok: true;
  /** Whether the end is before the start: the counts are then of the days from end to start. */
  reversed: boolean;
  days: number;
  weeks: number;
  weekRest: number;
  years: number;
  months: number;
  monthRest: number;
  totalMonths: number;
};

/** The days from `start` to `end`: end − start, plus one with `countEndDay` (both dates counted). */
export function daysBetween(start: CalendarDate | null, end: CalendarDate | null, countEndDay = false): DaysBetweenResult | Refusal {
  if (!start || !end) return refuse(msg('Enter both dates.'));
  const reversed = toDayNumber(end) < toDayNumber(start);
  const [from, to] = reversed ? [end, start] : [start, end];
  const extra = countEndDay ? 1 : 0;
  const days = toDayNumber(to) - toDayNumber(from) + extra;
  const difference = calendarDifference(from, addDays(to, extra));
  return {
    ok: true,
    reversed,
    days,
    weeks: Math.floor(days / DAYS_PER_WEEK),
    weekRest: days % DAYS_PER_WEEK,
    years: difference.years,
    months: difference.months,
    monthRest: difference.days,
    totalMonths: difference.totalMonths,
  };
}

// ——— Age ———

export type AgeResult = {
  ok: true;
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalWeeks: number;
  weekRest: number;
  totalDays: number;
  bornOn: Weekday;
  /** The date `on` is a birthday. */
  birthdayToday: boolean;
  nextBirthday: CalendarDate;
  daysToBirthday: number;
  nextAge: number;
};

export function age(birth: CalendarDate | null, on: CalendarDate | null): AgeResult | Refusal {
  if (!birth || !on) return refuse(msg('Enter the date of birth and the date to count to.'));
  if (toDayNumber(birth) > toDayNumber(on)) return refuse(msg('The date of birth is after the date to count to.'));
  const difference = calendarDifference(birth, on);
  const totalDays = toDayNumber(on) - toDayNumber(birth);
  const birthdayToday = difference.months === 0 && difference.days === 0;
  const nextAge = difference.years + (birthdayToday ? 0 : 1);
  const nextBirthday = addMonths(birth, nextAge * 12).date;
  return {
    ok: true,
    years: difference.years,
    months: difference.months,
    days: difference.days,
    totalMonths: difference.totalMonths,
    totalWeeks: Math.floor(totalDays / DAYS_PER_WEEK),
    weekRest: totalDays % DAYS_PER_WEEK,
    totalDays,
    bornOn: weekdayOf(birth),
    birthdayToday,
    nextBirthday,
    daysToBirthday: toDayNumber(nextBirthday) - toDayNumber(on),
    nextAge,
  };
}

// ——— Business days ———

/** The legal public holidays apply from 1986, when the Birthday of Martin Luther King, Jr. took effect. */
const HOLIDAYS_FROM_YEAR = 1986;
/** Juneteenth National Independence Day was added on 17 June 2021 (Pub. L. 117–17). */
const JUNETEENTH_FROM_YEAR = 2021;

export type HolidayKey =
  | 'new-year'
  | 'mlk'
  | 'washington'
  | 'memorial'
  | 'juneteenth'
  | 'independence'
  | 'labor'
  | 'columbus'
  | 'veterans'
  | 'thanksgiving'
  | 'christmas';

export const HOLIDAY_NAMES: Record<HolidayKey, string> = {
  'new-year': msg("New Year's Day"),
  mlk: msg('Birthday of Martin Luther King, Jr.'),
  washington: msg("Washington's Birthday"),
  memorial: msg('Memorial Day'),
  juneteenth: msg('Juneteenth National Independence Day'),
  independence: msg('Independence Day'),
  labor: msg('Labor Day'),
  columbus: msg('Columbus Day'),
  veterans: msg('Veterans Day'),
  thanksgiving: msg('Thanksgiving Day'),
  christmas: msg('Christmas Day'),
};

/** The `n`th `weekday` of a month (n = -1: the last). */
const nthWeekday = (year: number, month: number, weekday: Weekday, n: number): CalendarDate => {
  if (n > 0) {
    const first = weekdayOf({ year, month, day: 1 });
    return { year, month, day: 1 + ((weekday - first + 7) % 7) + (n - 1) * 7 };
  }
  const lastDay = daysInMonth(year, month);
  const last = weekdayOf({ year, month, day: lastDay });
  return { year, month, day: lastDay - ((last - weekday + 7) % 7) };
};

export type Holiday = { key: HolidayKey; date: CalendarDate; observed: CalendarDate };

/**
 * The legal public holidays of 5 U.S.C. 6103 in `year`, each with the day it's observed: a holiday
 * on a Saturday on the Friday before, one on a Sunday on the Monday after. Empty before 1986.
 */
export function usFederalHolidays(year: number): Holiday[] {
  if (year < HOLIDAYS_FROM_YEAR) return [];
  const MONDAY = 1;
  const THURSDAY = 4;
  const dates: Array<[HolidayKey, CalendarDate]> = [
    ['new-year', { year, month: 1, day: 1 }],
    ['mlk', nthWeekday(year, 1, MONDAY, 3)],
    ['washington', nthWeekday(year, 2, MONDAY, 3)],
    ['memorial', nthWeekday(year, 5, MONDAY, -1)],
    ...(year >= JUNETEENTH_FROM_YEAR ? ([['juneteenth', { year, month: 6, day: 19 }]] as Array<[HolidayKey, CalendarDate]>) : []),
    ['independence', { year, month: 7, day: 4 }],
    ['labor', nthWeekday(year, 9, MONDAY, 1)],
    ['columbus', nthWeekday(year, 10, MONDAY, 2)],
    ['veterans', { year, month: 11, day: 11 }],
    ['thanksgiving', nthWeekday(year, 11, THURSDAY, 4)],
    ['christmas', { year, month: 12, day: 25 }],
  ];
  return dates.map(([key, date]) => {
    const weekday = weekdayOf(date);
    const observed = weekday === 6 ? addDays(date, -1) : weekday === 0 ? addDays(date, 1) : date;
    return { key, date, observed };
  });
}

/** Observed holidays (all on weekdays) by day number, for the years around a range. */
const holidaysByDay = (fromYear: number, toYear: number): Map<number, Holiday> => {
  const map = new Map<number, Holiday>();
  for (let year = fromYear - 1; year <= toYear + 1; year += 1) {
    usFederalHolidays(year).forEach((holiday) => map.set(toDayNumber(holiday.observed), holiday));
  }
  return map;
};

const isWeekend = (dayNumber: number) => {
  const weekday = weekdayOfDay(dayNumber);
  return weekday === 0 || weekday === 6;
};

/** Monday to Friday among the days numbered first..last (inclusive). */
const weekdaysBetween = (first: number, last: number): number => {
  if (last < first) return 0;
  const total = last - first + 1;
  let count = Math.floor(total / DAYS_PER_WEEK) * 5;
  for (let day = first + Math.floor(total / DAYS_PER_WEEK) * DAYS_PER_WEEK; day <= last; day += 1) {
    if (!isWeekend(day)) count += 1;
  }
  return count;
};

const holidayRefusal = (from: CalendarDate, to: CalendarDate, skipHolidays: boolean): Refusal | null =>
  skipHolidays && (from.year < HOLIDAYS_FROM_YEAR || to.year < HOLIDAYS_FROM_YEAR)
    ? refuse(msg('US federal holidays are counted from 1986. Turn them off for earlier dates.'))
    : null;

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
 * end, or from the start itself with `countStartDay`, leaving out observed federal holidays with
 * `skipHolidays`.
 */
export function businessDaysBetween(
  start: CalendarDate | null,
  end: CalendarDate | null,
  options: { countStartDay?: boolean; skipHolidays?: boolean } = {},
): BusinessDaysResult | Refusal {
  if (!start || !end) return refuse(msg('Enter both dates.'));
  const reversed = toDayNumber(end) < toDayNumber(start);
  const [from, to] = reversed ? [end, start] : [start, end];
  const refusal = holidayRefusal(from, to, Boolean(options.skipHolidays));
  if (refusal) return refusal;
  const first = toDayNumber(from) + (options.countStartDay ? 0 : 1);
  const last = toDayNumber(to);
  const weekdays = weekdaysBetween(first, last);
  const holidays = options.skipHolidays
    ? [...holidaysByDay(from.year, to.year).entries()]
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
export function addBusinessDays(start: CalendarDate | null, count: number | null, options: { skipHolidays?: boolean } = {}): DateResult | Refusal {
  if (!start) return refuse(msg('Enter a date.'));
  if (count === null || !Number.isInteger(count)) return refuse(msg('Enter a whole number of business days.'));
  if (Math.abs(count) > MAX_BUSINESS_DAYS) return refuse(msg('Enter at most 100,000 business days.'));
  const step = count < 0 ? -1 : 1;
  // Five business days a week, so the result is within count × 7/5 days plus the holidays.
  const reach = Math.ceil((Math.abs(count) * DAYS_PER_WEEK) / 5) + 30;
  const edge = fromDayNumber(toDayNumber(start) + step * reach);
  const [low, high] = step > 0 ? [start, edge] : [edge, start];
  const refusal = holidayRefusal(low, high, Boolean(options.skipHolidays));
  if (refusal) return refusal;
  const holidays = options.skipHolidays ? holidaysByDay(low.year, high.year) : new Map<number, Holiday>();
  let day = toDayNumber(start);
  let left = Math.abs(count);
  while (left > 0) {
    day += step;
    if (!isWeekend(day) && !holidays.has(day)) left -= 1;
  }
  const date = fromDayNumber(day);
  if (!inRange(date)) return refuse(msg('The result is outside the years 1 to 9999.'));
  return { ok: true, date, clamped: false, dayCount: day - toDayNumber(start) };
}

// ——— Clock times and durations ———

/** "14:30" or "14:30:15", as a time field gives it: seconds since midnight, or null. */
export const parseClockTime = (text: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(text.trim());
  if (!match) return null;
  const [hours, minutes, seconds = 0] = match.slice(1).map((part) => (part === undefined ? 0 : Number(part)));
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return toSeconds(hours, minutes, seconds);
};

/** A time of day: "2:30 PM" with `hour12` (English), "14:30" otherwise; seconds only when there are some. */
export const formatClockTime = (secondsOfDay: number, hour12: boolean): string => {
  const total = Math.round(secondsOfDay);
  const hours = Math.floor(total / SECONDS_PER_HOUR);
  const minutes = Math.floor((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = total % SECONDS_PER_MINUTE;
  const rest = `${pad(minutes)}${seconds ? `:${pad(seconds)}` : ''}`;
  if (!hour12) return `${pad(hours)}:${rest}`;
  return `${hours % 12 === 0 ? 12 : hours % 12}:${rest} ${hours < 12 ? 'AM' : 'PM'}`;
};

/** A duration split into days, hours, minutes and seconds (all non-negative; see `negative`). */
export const splitDuration = (totalSeconds: number) => {
  const rounded = Math.round(Math.abs(totalSeconds) * 1000) / 1000;
  const days = Math.floor(rounded / SECONDS_PER_DAY);
  const hours = Math.floor((rounded % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const minutes = Math.floor((rounded % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = Math.round((rounded % SECONDS_PER_MINUTE) * 1000) / 1000;
  return { negative: totalSeconds < 0, days, hours, minutes, seconds };
};

/** A duration in seconds as h:mm:ss, hours not wrapped at 24: "26:05:00", "-1:30:00", "0:00:01.5". */
export const formatDurationClock = (totalSeconds: number): string => {
  const { negative, days, hours, minutes, seconds } = splitDuration(totalSeconds);
  const [whole, fraction] = String(seconds).split('.');
  return `${negative ? '-' : ''}${days * 24 + hours}:${pad(minutes)}:${pad(Number(whole))}${fraction ? `.${fraction}` : ''}`;
};

/** Hours, minutes and seconds in seconds. */
export const toSeconds = (hours = 0, minutes = 0, seconds = 0): number => hours * SECONDS_PER_HOUR + minutes * SECONDS_PER_MINUTE + seconds;

export type DurationResult = {
  ok: true;
  totalSeconds: number;
  /** h:mm:ss */
  clock: string;
  hours: number;
  minutes: number;
};

const durationResult = (totalSeconds: number): DurationResult => ({
  ok: true,
  totalSeconds,
  clock: formatDurationClock(totalSeconds),
  hours: totalSeconds / SECONDS_PER_HOUR,
  minutes: totalSeconds / SECONDS_PER_MINUTE,
});

export type DurationInput = { sign: 1 | -1; hours: number | null; minutes: number | null; seconds: number | null };

/** The sum of durations, each added or subtracted; empty parts are zero. */
export function sumDurations(rows: ReadonlyArray<DurationInput>): DurationResult | Refusal {
  const totals = rows.map(durationSeconds).filter((seconds): seconds is number => seconds !== null);
  if (totals.length === 0) return refuse(msg('Enter a duration in hours, minutes or seconds.'));
  const totalSeconds = totals.reduce((sum, seconds) => sum + seconds, 0);
  return durationResult(Math.round(totalSeconds * 1000) / 1000);
}

/** One duration in seconds, with its sign; null when every part is empty. */
export const durationSeconds = ({ sign, hours, minutes, seconds }: DurationInput): number | null =>
  hours === null && minutes === null && seconds === null ? null : sign * toSeconds(hours ?? 0, minutes ?? 0, seconds ?? 0);

/** From one time of day to the next: an end before the start is the next day. */
export function timeBetween(start: number | null, end: number | null): (DurationResult & { nextDay: boolean }) | Refusal {
  if (start === null || end === null) return refuse(msg('Enter a start time and an end time.'));
  const nextDay = end < start;
  return { ...durationResult(end - start + (nextDay ? SECONDS_PER_DAY : 0)), nextDay };
}

/** A time of day plus (or minus) a duration: the time it lands on and how many days later (or earlier). */
export function addToClock(start: number | null, durationSeconds: number | null, direction: 1 | -1 = 1): { ok: true; time: number; dayShift: number } | Refusal {
  if (start === null) return refuse(msg('Enter a start time.'));
  if (durationSeconds === null) return refuse(msg('Enter a duration in hours, minutes or seconds.'));
  const end = start + direction * durationSeconds;
  const dayShift = Math.floor(end / SECONDS_PER_DAY);
  return { ok: true, time: end - dayShift * SECONDS_PER_DAY, dayShift };
}

// ——— Time card ———

export const OVERTIME_AFTER_HOURS = 40;
export const OVERTIME_RATE = 1.5;

export type ShiftInput = { start: number | null; end: number | null; breakMinutes: number | null };
export type ShiftResult = { seconds: number; overnight: boolean } | { seconds: 0; missing: 'start' | 'end' } | null;

export type TimeCardResult = {
  ok: true;
  /** Per row: the time worked, why it's missing, or null for an empty row. */
  shifts: ShiftResult[];
  totalSeconds: number;
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  /** With an hourly rate: regular hours × rate + overtime hours × 1.5 × rate. */
  pay: { regular: number; overtime: number; total: number } | null;
};

const payFor = (regular: number, overtime: number) => ({ regular, overtime, total: regular + overtime });

/** A week of shifts: each from clock-in to clock-out (overnight when out is earlier) less the break. */
export function timeCard(rows: ReadonlyArray<ShiftInput>, hourlyRate: number | null = null): TimeCardResult | Refusal {
  const shifts: ShiftResult[] = [];
  for (const { start, end, breakMinutes } of rows) {
    if (start === null && end === null) {
      shifts.push(null);
      continue;
    }
    if (start === null || end === null) {
      shifts.push({ seconds: 0, missing: start === null ? 'start' : 'end' });
      continue;
    }
    const overnight = end < start;
    const worked = end - start + (overnight ? SECONDS_PER_DAY : 0) - (breakMinutes ?? 0) * SECONDS_PER_MINUTE;
    if (breakMinutes !== null && breakMinutes < 0) return refuse(msg('A break can’t be negative.'));
    if (worked < 0) return refuse(msg('A break is longer than the shift it’s in.'));
    shifts.push({ seconds: worked, overnight });
  }
  if (!shifts.some((shift) => shift && !('missing' in shift))) return refuse(msg('Enter a clock-in and a clock-out time.'));
  if (hourlyRate !== null && hourlyRate < 0) return refuse(msg('The hourly rate can’t be negative.'));
  const totalSeconds = shifts.reduce((sum, shift) => sum + (shift ? shift.seconds : 0), 0);
  const totalHours = totalSeconds / SECONDS_PER_HOUR;
  const regularHours = Math.min(totalHours, OVERTIME_AFTER_HOURS);
  const overtimeHours = Math.max(totalHours - OVERTIME_AFTER_HOURS, 0);
  const pay =
    hourlyRate === null
      ? null
      : payFor(regularHours * hourlyRate, overtimeHours * hourlyRate * OVERTIME_RATE);
  return { ok: true, shifts, totalSeconds, totalHours, regularHours, overtimeHours, pay };
}
