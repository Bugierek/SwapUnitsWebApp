import { describe, expect, it } from 'vitest';

import { expectAnswer } from '@/lib/calculators/electrical';
import { addBusinessDays, businessDaysBetween } from '@/lib/calculators/business-days';
import {
  addMonths,
  addToClock,
  addToDate,
  age,
  daysBetween,
  formatClockTime,
  formatDurationClock,
  fromDayNumber,
  isLeapYear,
  parseClockTime,
  parseIsoDate,
  sumDurations,
  timeBetween,
  timeCard,
  toDayNumber,
  toIsoDate,
  weekdayOf,
  type CalendarDate,
} from '@/lib/calculators/time';
import { publicHolidays } from '@/lib/calculators/holidays';

// The time and date calculators against hand-worked values.

const d = (text: string): CalendarDate => parseIsoDate(text)!;
const usFederalHolidays = (year: number) => publicHolidays(year, 'US');
const iso = (date: CalendarDate) => toIsoDate(date);
const hm = (text: string) => parseClockTime(text)!;

describe('the calendar', () => {
  it('follows the Gregorian leap-year rule (USNO examples)', () => {
    for (const year of [1700, 1800, 1900, 2100, 2026]) expect(isLeapYear(year), String(year)).toBe(false);
    for (const year of [1600, 2000, 2400, 2024]) expect(isLeapYear(year), String(year)).toBe(true);
  });

  it('numbers days from 1 January 1970, back to year 1', () => {
    expect(toDayNumber(d('1970-01-01'))).toBe(0);
    expect(toDayNumber(d('2000-01-01'))).toBe(10_957);
    expect(toDayNumber(d('0001-01-01'))).toBe(-719_162);
    expect(iso(fromDayNumber(toDayNumber(d('2024-02-29'))))).toBe('2024-02-29');
    expect(weekdayOf(d('2026-12-10'))).toBe(4); // a Thursday
    expect(weekdayOf(d('2026-01-01'))).toBe(4);
  });

  it('reads date fields and refuses days a month lacks', () => {
    expect(parseIsoDate('2026-02-29')).toBeNull();
    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate('')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
  });

  it('moves to the last day of a shorter month', () => {
    expect(addMonths(d('2026-01-31'), 1)).toEqual({ date: d('2026-02-28'), clamped: true });
    expect(addMonths(d('2024-01-31'), 1)).toEqual({ date: d('2024-02-29'), clamped: true });
    expect(addMonths(d('2026-03-31'), -1).date).toEqual(d('2026-02-28'));
    expect(addMonths(d('2026-12-10'), 1)).toEqual({ date: d('2027-01-10'), clamped: false });
  });
});

describe('date calculator', () => {
  it('adds and subtracts', () => {
    expect(expectAnswer(addToDate(d('2026-12-10'), { days: 30 }))).toMatchObject({ date: d('2027-01-09'), dayCount: 30 });
    expect(expectAnswer(addToDate(d('2026-01-31'), { months: 1 }))).toMatchObject({ date: d('2026-02-28'), clamped: true });
    expect(expectAnswer(addToDate(d('2026-12-10'), { years: 1, weeks: 2 }, -1)).date).toEqual(d('2025-11-26'));
  });

  it('refuses what it can’t do', () => {
    expect(addToDate(null, { days: 1 }).ok).toBe(false);
    expect(addToDate(d('2026-12-10'), { days: 1.5 }).ok).toBe(false);
    expect(addToDate(d('9999-12-31'), { days: 1 }).ok).toBe(false);
  });
});

describe('days between dates', () => {
  it('counts end minus start, or both days', () => {
    expect(expectAnswer(daysBetween(d('2026-01-01'), d('2026-12-31')))).toMatchObject({ days: 364, weeks: 52, weekRest: 0, years: 0, months: 11, monthRest: 30 });
    expect(expectAnswer(daysBetween(d('2026-01-01'), d('2026-12-31'), true))).toMatchObject({ days: 365, years: 1, months: 0, monthRest: 0 });
    expect(expectAnswer(daysBetween(d('2024-01-01'), d('2025-01-01')))).toMatchObject({ days: 366, years: 1 });
  });

  it('counts backwards when the end comes first', () => {
    expect(expectAnswer(daysBetween(d('2026-12-25'), d('2026-12-10')))).toMatchObject({ reversed: true, days: 15, weeks: 2, weekRest: 1 });
    expect(daysBetween(d('2026-12-25'), null).ok).toBe(false);
  });
});

describe('age', () => {
  it('counts years, months and days, and the next birthday', () => {
    expect(expectAnswer(age(d('1990-05-15'), d('2026-12-10')))).toMatchObject({
      years: 36,
      months: 6,
      days: 25,
      nextBirthday: d('2027-05-15'),
      nextAge: 37,
      daysToBirthday: 156,
      birthdayToday: false,
    });
  });

  it('has a 29 February birthday on 28 February in other years', () => {
    expect(expectAnswer(age(d('2024-02-29'), d('2025-02-28')))).toMatchObject({ years: 1, months: 0, days: 0, birthdayToday: true, nextBirthday: d('2025-02-28') });
    expect(expectAnswer(age(d('2024-02-29'), d('2025-02-27')))).toMatchObject({ years: 0, months: 11, days: 29, daysToBirthday: 1 });
    expect(expectAnswer(age(d('2024-02-29'), d('2027-03-01'))).nextBirthday).toEqual(d('2028-02-29'));
  });

  it('refuses a birth after the date', () => {
    expect(age(d('2027-01-01'), d('2026-12-10')).ok).toBe(false);
  });
});

describe('business days', () => {
  it('lists the 2026 holidays with their observed days', () => {
    const observed = Object.fromEntries(usFederalHolidays(2026).map((holiday) => [holiday.key, iso(holiday.observed)]));
    expect(observed).toEqual({
      'new-year': '2026-01-01',
      mlk: '2026-01-19',
      washington: '2026-02-16',
      memorial: '2026-05-25',
      juneteenth: '2026-06-19',
      independence: '2026-07-03', // July 4 is a Saturday
      labor: '2026-09-07',
      columbus: '2026-10-12',
      veterans: '2026-11-11',
      thanksgiving: '2026-11-26',
      christmas: '2026-12-25',
    });
  });

  it('moves Saturday holidays to Friday and Sunday ones to Monday (2027)', () => {
    const observed = Object.fromEntries(usFederalHolidays(2027).map((holiday) => [holiday.key, iso(holiday.observed)]));
    expect(observed).toMatchObject({ juneteenth: '2027-06-18', independence: '2027-07-05', christmas: '2027-12-24' });
    // New Year's Day 2028 is a Saturday: observed on Friday 31 December 2027.
    const december = expectAnswer(businessDaysBetween(d('2027-12-01'), d('2027-12-31'), { countStartDay: true, skipHolidays: true }));
    expect(december.holidays.map((holiday) => iso(holiday.observed))).toEqual(['2027-12-24', '2027-12-31']);
  });

  it('has Juneteenth from 2021 and no holidays before 1986', () => {
    expect(usFederalHolidays(2020).some((holiday) => holiday.key === 'juneteenth')).toBe(false);
    expect(usFederalHolidays(2021).find((holiday) => holiday.key === 'juneteenth')?.observed).toEqual(d('2021-06-18'));
    expect(usFederalHolidays(1985)).toEqual([]);
    expect(businessDaysBetween(d('1985-01-01'), d('1986-01-31'), { skipHolidays: true }).ok).toBe(false);
  });

  it('counts January 2026', () => {
    // 22 weekdays; 1 and 19 January are holidays.
    expect(expectAnswer(businessDaysBetween(d('2026-01-01'), d('2026-01-31'), { countStartDay: true }))).toMatchObject({ businessDays: 22, calendarDays: 31, weekendDays: 9 });
    expect(expectAnswer(businessDaysBetween(d('2026-01-01'), d('2026-01-31'), { countStartDay: true, skipHolidays: true })).businessDays).toBe(20);
    // Without the start day: 2 to 31 January, 21 weekdays less 19 January.
    expect(expectAnswer(businessDaysBetween(d('2026-01-01'), d('2026-01-31'), { skipHolidays: true })).businessDays).toBe(20);
    expect(expectAnswer(businessDaysBetween(d('2026-01-31'), d('2026-01-01'), { countStartDay: true })).reversed).toBe(true);
  });

  it('adds business days over weekends and holidays', () => {
    expect(expectAnswer(addBusinessDays(d('2026-12-24'), 1, { skipHolidays: true })).date).toEqual(d('2026-12-28'));
    expect(expectAnswer(addBusinessDays(d('2026-12-24'), 1)).date).toEqual(d('2026-12-25'));
    expect(expectAnswer(addBusinessDays(d('2026-07-06'), -1, { skipHolidays: true })).date).toEqual(d('2026-07-02'));
    expect(expectAnswer(addBusinessDays(d('2026-12-10'), 10)).date).toEqual(d('2026-12-24'));
    expect(addBusinessDays(d('2026-12-10'), 1.5).ok).toBe(false);
  });
});

describe('time calculator', () => {
  it('adds and subtracts durations', () => {
    const sum = expectAnswer(
      sumDurations([
        { sign: 1, hours: 1, minutes: 45, seconds: 30 },
        { sign: 1, hours: 2, minutes: 30, seconds: 45 },
      ]),
    );
    expect(sum).toMatchObject({ clock: '4:16:15', totalSeconds: 15_375 });
    expect(sum.hours).toBeCloseTo(4.270833, 6);
    expect(
      expectAnswer(
        sumDurations([
          { sign: 1, hours: 1, minutes: null, seconds: null },
          { sign: -1, hours: 1, minutes: 30, seconds: null },
        ]),
      ).clock,
    ).toBe('-0:30:00');
    expect(expectAnswer(sumDurations([{ sign: 1, hours: 25, minutes: 90, seconds: 1.5 }])).clock).toBe('26:30:01.5');
    expect(sumDurations([{ sign: 1, hours: null, minutes: null, seconds: null }]).ok).toBe(false);
  });

  it('measures from one time of day to another, past midnight', () => {
    expect(expectAnswer(timeBetween(hm('09:15'), hm('17:45')))).toMatchObject({ clock: '8:30:00', nextDay: false });
    expect(expectAnswer(timeBetween(hm('22:00'), hm('06:30')))).toMatchObject({ clock: '8:30:00', nextDay: true, hours: 8.5 });
  });

  it('adds a duration to a time of day', () => {
    expect(expectAnswer(addToClock(hm('22:30'), 3 * 3600))).toMatchObject({ time: hm('01:30'), dayShift: 1 });
    expect(expectAnswer(addToClock(hm('01:00'), 2 * 3600, -1))).toMatchObject({ time: hm('23:00'), dayShift: -1 });
  });

  it('writes times of day and durations', () => {
    expect(formatClockTime(0, true)).toBe('12:00 AM');
    expect(formatClockTime(hm('13:05'), true)).toBe('1:05 PM');
    expect(formatClockTime(hm('12:00'), true)).toBe('12:00 PM');
    expect(formatClockTime(hm('13:05'), false)).toBe('13:05');
    expect(formatClockTime(hm('13:05') + 7, false)).toBe('13:05:07');
    expect(formatDurationClock(90_061)).toBe('25:01:01');
    expect(parseClockTime('24:00')).toBeNull();
    expect(parseClockTime('7:05')).toBe(7 * 3600 + 5 * 60);
  });
});

describe('time card', () => {
  const day = (start: string, end: string, breakMinutes: number | null = 30) => ({ start: hm(start), end: hm(end), breakMinutes });
  const week = Array.from({ length: 5 }, () => day('09:00', '17:30'));

  it('totals a 40-hour week with no overtime', () => {
    expect(expectAnswer(timeCard(week))).toMatchObject({ totalHours: 40, regularHours: 40, overtimeHours: 0, pay: null });
  });

  it('pays hours over 40 at one and a half times the rate', () => {
    const result = expectAnswer(timeCard([...week, day('09:00', '13:00', null)], 20));
    expect(result).toMatchObject({ totalHours: 44, regularHours: 40, overtimeHours: 4 });
    expect(result.pay).toEqual({ regular: 800, overtime: 120, total: 920 });
  });

  it('runs overnight shifts past midnight and skips empty rows', () => {
    const result = expectAnswer(timeCard([day('22:00', '06:00'), { start: null, end: null, breakMinutes: null }]));
    expect(result.totalHours).toBe(7.5);
    expect(result.shifts).toEqual([{ seconds: 27_000, overnight: true }, null]);
  });

  it('flags a half-filled row and refuses impossible breaks', () => {
    expect(expectAnswer(timeCard([day('09:00', '17:00'), { start: hm('09:00'), end: null, breakMinutes: null }])).shifts[1]).toEqual({ seconds: 0, missing: 'end' });
    expect(timeCard([day('09:00', '09:20', 30)]).ok).toBe(false);
    expect(timeCard([{ start: null, end: null, breakMinutes: null }]).ok).toBe(false);
  });
});
