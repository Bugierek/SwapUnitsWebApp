// Calendar dates in the Gregorian calendar, counted as whole days (day numbers from 1 January
// 1970, as Date.UTC counts them), so no time zone or daylight saving change moves them. Shared by
// the time and date calculators (time.ts) and the public holidays (holidays.ts). The leap-year rule
// is the US Naval Observatory's.

export const MS_PER_DAY = 86_400_000;

export type CalendarDate = { year: number; month: number; day: number };
/** 0 is Sunday, 6 Saturday (as Date.getUTCDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const SATURDAY: Weekday = 6;

/** Divisible by 4, except century years not divisible by 400: 1900 and 2100 aren't leap years, 2000 is. */
export const isLeapYear = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const daysInMonth = (year: number, month: number): number => (month === 2 && isLeapYear(year) ? 29 : MONTH_DAYS[month - 1]);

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

export const isWeekendDay = (dayNumber: number): boolean => {
  const weekday = weekdayOfDay(dayNumber);
  return weekday === 0 || weekday === 6;
};

export const addDays = (date: CalendarDate, days: number): CalendarDate => fromDayNumber(toDayNumber(date) + days);
