import { msg } from '@/i18n/translate';
import { fromDayNumber, isWeekendDay, toDayNumber, type CalendarDate } from './calendar';
import { refuse, type Refusal } from './electrical';
import type { DaysOff } from './holiday-pages';
import { holidayCalendar, holidaysByObservedDay, type CountryCode, type Holiday, type RegionCode } from './holidays';

// The vacation planner: where to put a number of leave days in a year so that, with the weekends,
// the public holidays of a country (and region) and the visitor's own days off, they make the
// longest breaks. A break is a run of days off in a row with at least one leave day and at least
// one holiday or own day off on a weekday in it; leave that only lengthens an ordinary weekend
// isn't planned. Monday to Friday are the working days and leave is taken only on them, within the
// year; a break may run into the days off just before or after it. A shortest break can be set, for
// a week away rather than long weekends.
//
// The plan is exact: every way of filling the working days between days off is weighed by dynamic
// programming over the days of the year, for the most days off in breaks, then the fewest leave
// days. Plans as good as the best are all offered, fewest and longest breaks first.

export const MAX_LEAVE_DAYS = 60;
/** The plans offered when several are as good as the best. */
const MAX_PLANS = 10;
// Equal plans gathered before choosing the ones offered (there can be thousands).
export const GATHERED_PLANS = 200;
// Days looked at before and after the year: more than any run of days off without leave.
const MARGIN = 14;
// A plan's score: days off first, then fewer leave days (never more than MAX_LEAVE_DAYS).
const SCORE_PER_DAY = 100;

/** A break: its days off in a row (leave included) and the holidays in it, weekends included. */
export type VacationBreak = DaysOff & {
  leave: CalendarDate[];
  /** The visitor's own days off in it. */
  ownDays: CalendarDate[];
};

export type VacationPlan = { breaks: VacationBreak[]; leaveDays: number; daysOff: number };

export type VacationResult = {
  ok: true;
  /** The best plan first, then those as good as it (at most MAX_PLANS). */
  plans: VacationPlan[];
  /** How many plans are as good as the best, when fewer than gathered. */
  tied: number | null;
  /** The public holidays observed in the year. */
  holidays: Holiday[];
};

export type VacationOptions = {
  year: number;
  country: CountryCode;
  region?: RegionCode;
  leaveDays: number | null;
  ownDaysOff?: ReadonlyArray<CalendarDate>;
  /** The shortest break worth planning, in days off in a row (any length when not given). */
  minBreakDays?: number;
};

type Candidate = { start: number; end: number; cost: number; score: number };

export function planVacation({ year, country, region, leaveDays, ownDaysOff = [], minBreakDays = 1 }: VacationOptions): VacationResult | Refusal {
  if (leaveDays === null || !Number.isInteger(leaveDays) || leaveDays < 1 || leaveDays > MAX_LEAVE_DAYS) {
    return refuse(msg('Enter a whole number of leave days from 1 to {max}.'), { max: String(MAX_LEAVE_DAYS) });
  }
  const calendar = holidayCalendar(country, region);
  if (year < calendar.fromYear) return refuse(msg('These holidays are counted from {year}.'), { year: String(calendar.fromYear) });

  const yearStart = toDayNumber({ year, month: 1, day: 1 });
  const yearEnd = toDayNumber({ year, month: 12, day: 31 });
  const first = yearStart - MARGIN;
  const length = yearEnd + MARGIN - first + 1;

  const holidaysOn = holidaysByObservedDay(year, country, region);
  const own = new Set(ownDaysOff.map(toDayNumber));
  const off = new Uint8Array(length);
  const anchor = new Uint8Array(length);
  for (let index = 0; index < length; index += 1) {
    const day = first + index;
    const weekend = isWeekendDay(day);
    const holiday = holidaysOn.has(day) || own.has(day);
    off[index] = weekend || holiday ? 1 : 0;
    anchor[index] = holiday && !weekend ? 1 : 0;
  }
  const working = (index: number) => index < 0 || index >= length || !off[index];
  const leaveAllowed = (index: number) => first + index >= yearStart && first + index <= yearEnd;

  // Every possible break: a run from `start` to `end` with working days on both sides, its working
  // days all leave, with a holiday or own day off in it.
  const starts: Candidate[][] = Array.from({ length }, () => []);
  for (let start = 0; start < length; start += 1) {
    if (!working(start - 1)) continue;
    let cost = 0;
    let anchored = false;
    for (let end = start; end < length; end += 1) {
      if (!off[end]) {
        if (!leaveAllowed(end)) break;
        cost += 1;
        if (cost > leaveDays) break;
      }
      if (anchor[end]) anchored = true;
      const days = end - start + 1;
      if (cost > 0 && anchored && days >= minBreakDays && working(end + 1)) {
        starts[start].push({ start, end, cost, score: days * SCORE_PER_DAY - cost });
      }
    }
  }

  // best[t * width + c]: the best score from breaks starting on or after day t with c leave days.
  const width = leaveDays + 1;
  const best = new Int32Array((length + 1) * width);
  const at = (t: number, c: number) => best[Math.min(t, length) * width + c];
  for (let t = length - 1; t >= 0; t -= 1) {
    for (let c = 0; c <= leaveDays; c += 1) {
      let value = at(t + 1, c);
      // Each day's candidates come in order of cost.
      for (const candidate of starts[t]) {
        if (candidate.cost > c) break;
        value = Math.max(value, candidate.score + at(candidate.end + 2, c - candidate.cost));
      }
      best[t * width + c] = value;
    }
  }
  if (at(0, leaveDays) === 0) {
    return minBreakDays > 1
      ? refuse(msg('No break of {days} days or more can be made around a holiday with these leave days.'), { days: String(minBreakDays) })
      : refuse(msg('No holiday or day of your own falls on a weekday in this year to plan around.'));
  }

  // Every plan with the best score, up to GATHERED_PLANS of them.
  const gathered: Candidate[][] = [];
  let complete = true;
  const chosen: Candidate[] = [];
  const gather = (t: number, c: number) => {
    if (gathered.length >= GATHERED_PLANS) {
      complete = false;
      return;
    }
    const target = at(t, c);
    if (target === 0) {
      gathered.push([...chosen]);
      return;
    }
    for (const candidate of starts[t]) {
      if (candidate.cost <= c && candidate.score + at(candidate.end + 2, c - candidate.cost) === target) {
        chosen.push(candidate);
        gather(candidate.end + 2, c - candidate.cost);
        chosen.pop();
      }
    }
    if (at(t + 1, c) === target) gather(t + 1, c);
  };
  gather(0, leaveDays);

  const toBreak = (candidate: Candidate): VacationBreak => {
    const leave: CalendarDate[] = [];
    const holidays: Holiday[] = [];
    const ownDays: CalendarDate[] = [];
    for (let index = candidate.start; index <= candidate.end; index += 1) {
      const day = first + index;
      if (!off[index]) leave.push(fromDayNumber(day));
      holidays.push(...(holidaysOn.get(day) ?? []));
      if (own.has(day)) ownDays.push(fromDayNumber(day));
    }
    return { start: fromDayNumber(first + candidate.start), end: fromDayNumber(first + candidate.end), days: candidate.end - candidate.start + 1, leave, holidays, ownDays };
  };
  const longest = (plan: Candidate[]) => Math.max(...plan.map((candidate) => candidate.end - candidate.start));
  const plans = gathered
    .sort((a, b) => a.length - b.length || longest(b) - longest(a))
    .slice(0, MAX_PLANS)
    .map((plan): VacationPlan => {
      const breaks = plan.map(toBreak);
      return {
        breaks,
        leaveDays: breaks.reduce((sum, item) => sum + item.leave.length, 0),
        daysOff: breaks.reduce((sum, item) => sum + item.days, 0),
      };
    });

  const holidays = [...holidaysOn.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([, held]) => held)
    .filter((holiday) => holiday.observed.year === year);
  return { ok: true, plans, tied: complete ? gathered.length : null, holidays };
}
