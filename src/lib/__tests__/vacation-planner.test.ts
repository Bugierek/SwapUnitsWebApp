import { describe, expect, it } from 'vitest';

import { isWeekendDay, toDayNumber, type CalendarDate } from '@/lib/calculators/calendar';
import { expectAnswer } from '@/lib/calculators/electrical';
import { COUNTRY_CODES, publicHolidays, type CountryCode, type RegionCode } from '@/lib/calculators/holidays';
import { toIsoDate as iso } from '@/lib/calculators/time';
import { MAX_LEAVE_DAYS, planVacation, type VacationOptions } from '@/lib/calculators/vacation-planner';

const date = (month: number, day: number, year = 2027): CalendarDate => ({ year, month, day });
const best = (country: CountryCode, leaveDays: number, extra: Partial<Pick<VacationOptions, 'region' | 'ownDaysOff' | 'minBreakDays'>> = {}) =>
  expectAnswer(planVacation({ year: 2027, country, leaveDays, ...extra }));

// The most days off in breaks for up to `leaveDays` (1 or 2) leave days, by trying every choice:
// a run of days off counts when it holds a leave day and a holiday on a weekday.
function bruteForce(country: CountryCode, leaveDays: 1 | 2, region?: RegionCode): number {
  const first = toDayNumber(date(1, 1)) - 14;
  const last = toDayNumber(date(12, 31)) + 14;
  const holidays = new Set([2026, 2027, 2028].flatMap((year) => publicHolidays(year, country, region)).map((holiday) => toDayNumber(holiday.observed)));
  const off = (day: number) => isWeekendDay(day) || holidays.has(day);
  const workdays: number[] = [];
  for (let day = toDayNumber(date(1, 1)); day <= toDayNumber(date(12, 31)); day += 1) if (!off(day)) workdays.push(day);
  const value = (leave: number[]) => {
    const isOff = (day: number) => day >= first && day <= last && (off(day) || leave.includes(day));
    const runs = new Map<number, number>();
    for (const day of leave) {
      let start = day;
      while (isOff(start - 1)) start -= 1;
      let end = day;
      while (isOff(end + 1)) end += 1;
      let anchored = false;
      for (let each = start; each <= end; each += 1) if (holidays.has(each) && !isWeekendDay(each)) anchored = true;
      if (anchored) runs.set(start, end - start + 1);
    }
    return [...runs.values()].reduce((sum, days) => sum + days, 0);
  };
  let most = 0;
  workdays.forEach((one, index) => {
    most = Math.max(most, value([one]));
    if (leaveDays === 2) for (const two of workdays.slice(index + 1)) most = Math.max(most, value([one, two]));
  });
  return most;
}

describe('vacation planner', () => {
  it('finds as many days off as trying every choice, for one and two leave days', () => {
    for (const country of COUNTRY_CODES) {
      for (const leaveDays of [1, 2] as const) {
        expect(best(country, leaveDays).plans[0].daysOff, `${country} ${leaveDays}`).toBe(bruteForce(country, leaveDays));
      }
    }
    expect(best('GB', 2, { region: 'scotland' }).plans[0].daysOff).toBe(bruteForce('GB', 2, 'scotland'));
    expect(best('DE', 2, { region: 'BY' }).plans[0].daysOff).toBe(bruteForce('DE', 2, 'BY'));
  });

  it('plans Poland 2027 by hand', () => {
    // One day: four days off, such as Friday 28 May after Corpus Christi or Friday 12 November
    // after Independence Day; 11 plans are as good.
    const one = best('PL', 1);
    expect(one.plans[0].daysOff).toBe(4);
    expect(one.tied).toBe(11);
    const bridges = one.plans.map((plan) => iso(plan.breaks[0].leave[0]));
    expect(bridges).toEqual(expect.arrayContaining(['2027-05-28', '2027-11-12']));
    // Ten days: 34 days off, starting with 1 to 10 January (New Year's Day on a Friday, Epiphany on
    // a Wednesday, leave on 4, 5, 7 and 8 January).
    const ten = best('PL', 10).plans[0];
    expect(ten.daysOff).toBe(34);
    expect(ten.leaveDays).toBe(10);
    expect(ten.breaks[0]).toMatchObject({ start: date(1, 1), end: date(1, 10), days: 10 });
    expect(ten.breaks[0].leave.map(iso)).toEqual(['2027-01-04', '2027-01-05', '2027-01-07', '2027-01-08']);
  });

  it('turns ten US leave days into ten four-day weekends', () => {
    const plan = best('US', 10).plans[0];
    expect(plan.daysOff).toBe(40);
    expect(plan.breaks).toHaveLength(10);
    expect(plan.breaks.every((item) => item.days === 4 && item.leave.length === 1)).toBe(true);
  });

  it('plans around your own days off', () => {
    // India: only Republic Day (Tuesday 26 January) falls on a weekday in 2027.
    const alone = best('IN', 1);
    expect(alone.tied).toBe(1);
    expect(alone.plans[0].breaks[0]).toMatchObject({ start: date(1, 23), end: date(1, 26), days: 4, leave: [date(1, 25)] });
    // A day off of your own on Wednesday 27 January lengthens that break by a day.
    const own = best('IN', 1, { ownDaysOff: [date(1, 27)] }).plans[0].breaks[0];
    expect(own).toMatchObject({ start: date(1, 23), end: date(1, 27), days: 5, ownDays: [date(1, 27)] });
  });

  it('keeps to the shortest break', () => {
    const week = best('GB', 10, { minBreakDays: 9 }).plans[0];
    expect(week.breaks.every((item) => item.days >= 9)).toBe(true);
    expect(planVacation({ year: 2027, country: 'GB', leaveDays: 2, minBreakDays: 16 })).toMatchObject({ ok: false });
  });

  it('lists equally good plans, fewest and longest breaks first', () => {
    const result = best('DE', 10);
    expect(result.plans.length).toBeGreaterThan(1);
    expect(new Set(result.plans.map((plan) => plan.daysOff)).size).toBe(1);
    const counts = result.plans.map((plan) => plan.breaks.length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
  });

  it('refuses leave days it cannot plan', () => {
    for (const leaveDays of [null, 0, 1.5, MAX_LEAVE_DAYS + 1]) {
      expect(planVacation({ year: 2027, country: 'PL', leaveDays })).toMatchObject({ ok: false });
    }
    expect(best('PL', MAX_LEAVE_DAYS).plans[0].leaveDays).toBe(MAX_LEAVE_DAYS);
  });
});
