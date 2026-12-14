import { fromDayNumber, isWeekendDay, toDayNumber, type CalendarDate } from './calendar';
import { countryRegions, observedHolidays, publicHolidays, type CountryCode, type Holiday, type RegionCode } from './holidays';

// The public holidays pages (/holidays/germany; paths in country-pages.ts): the year's holidays from
// holidays.ts, which regions keep which days, and the long weekends they make.

/** A holiday kept only in some regions, on the same day in each of them. */
export type RegionalHoliday = { holiday: Holiday; regions: RegionCode[] };

/**
 * A year's holidays, by observed date: those of the whole country (in every region, on the same
 * day) and those only some regions keep. The same holiday on different days in different regions
 * (the UK's summer bank holiday) is one row per day. Germany's `common` region isn't a place, so
 * it doesn't count as one.
 */
export function holidaysByRegion(year: number, country: CountryCode): { national: Holiday[]; regional: RegionalHoliday[] } {
  const places = countryRegions(country)?.filter((region) => !region.common);
  if (!places) return { national: observedHolidays(year, country), regional: [] };
  const rows = new Map<string, RegionalHoliday>();
  for (const place of places) {
    for (const holiday of observedHolidays(year, country, place.key)) {
      const id = `${holiday.key}|${toDayNumber(holiday.observed)}`;
      const row = rows.get(id) ?? { holiday, regions: [] };
      row.regions.push(place.key);
      rows.set(id, row);
    }
  }
  const byDate = (a: RegionalHoliday, b: RegionalHoliday) => toDayNumber(a.holiday.observed) - toDayNumber(b.holiday.observed);
  const all = [...rows.values()].sort(byDate);
  return {
    national: all.filter((row) => row.regions.length === places.length).map((row) => row.holiday),
    regional: all.filter((row) => row.regions.length < places.length),
  };
}

/**
 * The holidays of the year itself (a holiday of the next year observed in it, such as New Year's
 * Day 2028 on 31 December 2027 in the US, is listed but not counted) and those of them observed on
 * a weekday.
 */
export function holidayCounts(holidays: readonly Holiday[], year: number): { holidays: number; onWeekdays: number } {
  const own = holidays.filter((holiday) => holiday.date.year === year);
  return { holidays: own.length, onWeekdays: own.filter((holiday) => !isWeekendDay(toDayNumber(holiday.observed))).length };
}

/** Days off in a row, weekends and holidays, with the holidays in them. */
export type DaysOff = { start: CalendarDate; end: CalendarDate; days: number; holidays: Holiday[] };

/** A working day between two runs of days off: taking it off gives `days` in a row. */
export type BridgeDay = { day: CalendarDate; days: number };

/**
 * The long weekends of a year (three or more days off in a row, holidays included, with a holiday
 * observed in the year) and its bridge days (one working day between days off), with the
 * region's holidays (the first region when none is given). Runs crossing into the next or last year
 * count, with that year's holidays.
 */
export function longWeekends(year: number, country: CountryCode, region?: RegionCode): { weekends: DaysOff[]; bridges: BridgeDay[] } {
  // Each holiday once, whichever year it's observed in: only the days around the year are looked at.
  const holidays = [year - 1, year, year + 1].flatMap((each) => publicHolidays(each, country, region));
  const onDay = new Map<number, Holiday[]>();
  for (const holiday of holidays) {
    const day = toDayNumber(holiday.observed);
    onDay.set(day, [...(onDay.get(day) ?? []), holiday]);
  }
  const isOff = (day: number) => isWeekendDay(day) || onDay.has(day);
  const inYear = (day: number) => fromDayNumber(day).year === year;

  // Every run of days off from a week before the year to a week after it.
  const first = toDayNumber({ year, month: 1, day: 1 }) - 7;
  const last = toDayNumber({ year, month: 12, day: 31 }) + 7;
  const runs: Array<{ start: number; end: number }> = [];
  for (let day = first; day <= last; day += 1) {
    if (!isOff(day)) continue;
    const previous = runs.at(-1);
    if (previous && previous.end === day - 1) previous.end = day;
    else runs.push({ start: day, end: day });
  }

  const weekends = runs
    .map((run) => {
      const days = Array.from({ length: run.end - run.start + 1 }, (_, index) => run.start + index);
      return { run, held: days.flatMap((day) => onDay.get(day) ?? []) };
    })
    .filter(({ run, held }) => run.end - run.start >= 2 && held.some((holiday) => holiday.observed.year === year))
    .map(({ run, held }) => ({ start: fromDayNumber(run.start), end: fromDayNumber(run.end), days: run.end - run.start + 1, holidays: held }));

  const bridges = runs.slice(1).flatMap((run, index) => {
    const before = runs[index];
    const day = before.end + 1;
    return run.start === day + 1 && inYear(day) ? [{ day: fromDayNumber(day), days: run.end - before.start + 1 }] : [];
  });

  return { weekends, bridges };
}
