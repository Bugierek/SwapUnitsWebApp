import { describe, expect, it } from 'vitest';

import { isIndexable, languageAlternates } from '@/i18n/rollout';
import type { CalendarDate } from '@/lib/calculators/calendar';
import { HOLIDAY_PAGES, findCountryPage, holidaysPath } from '@/lib/calculators/country-pages';
import { holidayCounts, holidaysByRegion, longWeekends } from '@/lib/calculators/holiday-pages';
import { COUNTRY_CODES } from '@/lib/calculators/holidays';

// The public holidays pages: which regions keep which days, and the long weekends and bridge days
// of 2027, counted by hand from each country's 2027 calendar.

const iso = ({ year, month, day }: CalendarDate) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

describe('holidays by region', () => {
  it('lists a country without regions whole', () => {
    const { national, regional } = holidaysByRegion(2027, 'PL');
    expect(national).toHaveLength(14);
    expect(regional).toEqual([]);
  });

  it('splits the UK into the days every nation keeps and the rest, one row per day', () => {
    const { national, regional } = holidaysByRegion(2027, 'GB');
    // Christmas and Boxing Day on a weekend: the substitutes, 27 and 28 December, in all three.
    expect(national.map((holiday) => `${holiday.key} ${iso(holiday.observed)}`)).toEqual([
      'new-year 2027-01-01',
      'good-friday 2027-03-26',
      'early-may 2027-05-03',
      'spring-bank 2027-05-31',
      'christmas 2027-12-27',
      'boxing-day 2027-12-28',
    ]);
    expect(regional.map((row) => `${row.holiday.key} ${iso(row.holiday.observed)} ${row.regions.join(',')}`)).toEqual([
      'second-january 2027-01-04 scotland',
      'st-patrick 2027-03-17 northern-ireland',
      'easter-monday 2027-03-29 england-wales,northern-ireland',
      'boyne 2027-07-12 northern-ireland',
      'summer-bank 2027-08-02 scotland',
      'summer-bank 2027-08-30 england-wales,northern-ireland',
      'st-andrew 2027-11-30 scotland',
    ]);
  });

  it("names the German states that keep each day, without the states' shared list as a place", () => {
    const { national, regional } = holidaysByRegion(2027, 'DE');
    expect(national).toHaveLength(9);
    const where = Object.fromEntries(regional.map((row) => [row.holiday.key, row.regions]));
    expect(where['corpus-christi']).toEqual(['BW', 'BY', 'HE', 'NW', 'RP', 'SL']);
    expect(where.reformation).toEqual(['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH']);
    expect(where.repentance).toEqual(['SN']);
    expect(regional.some((row) => row.regions.includes('de-all'))).toBe(false);
  });
});

describe('holiday counts', () => {
  it("counts the year's own holidays: the US has eleven, with New Year 2028 listed on 31 December but not counted", () => {
    const { national } = holidaysByRegion(2027, 'US');
    expect(national).toHaveLength(12);
    expect(holidayCounts(national, 2027)).toEqual({ holidays: 11, onWeekdays: 11 });
    expect(holidayCounts(holidaysByRegion(2027, 'PL').national, 2027)).toEqual({ holidays: 14, onWeekdays: 8 });
  });
});

describe('long weekends', () => {
  const runs = (result: ReturnType<typeof longWeekends>) => result.weekends.map((run) => `${iso(run.start)} ${run.days}`);
  const bridges = (result: ReturnType<typeof longWeekends>) => result.bridges.map((bridge) => `${iso(bridge.day)} ${bridge.days}`);

  it('counts Poland 2027: Saturday 1 May joins Monday 3 May, Thursday holidays make bridges', () => {
    const poland = longWeekends(2027, 'PL');
    expect(runs(poland)).toEqual(['2027-01-01 3', '2027-03-27 3', '2027-05-01 3', '2027-10-30 3', '2027-12-24 3']);
    expect(bridges(poland)).toEqual(['2027-05-28 4', '2027-11-12 4']);
  });

  it('counts the US, with New Year 2028 observed on 31 December 2027 and the Friday after Thanksgiving', () => {
    const us = longWeekends(2027, 'US');
    expect(us.weekends).toHaveLength(10);
    expect(runs(us).at(-1)).toBe('2027-12-31 3');
    expect(bridges(us)).toEqual(['2027-11-12 4', '2027-11-26 4']);
  });

  it('counts Easter and Christmas as four days in England and Wales', () => {
    expect(runs(longWeekends(2027, 'GB', 'england-wales'))).toEqual([
      '2027-01-01 3',
      '2027-03-26 4',
      '2027-05-01 3',
      '2027-05-29 3',
      '2027-08-28 3',
      '2027-12-25 4',
    ]);
  });

  it('finds the bridges before Australia Day and Melbourne Cup Day in Victoria', () => {
    expect(bridges(longWeekends(2027, 'AU', 'vic'))).toEqual(['2027-01-25 4', '2027-11-01 4']);
  });

  it('keeps only runs of three or more days with a holiday observed in the year', () => {
    for (const country of COUNTRY_CODES) {
      for (const run of longWeekends(2027, country).weekends) {
        expect(run.days).toBeGreaterThanOrEqual(3);
        expect(run.holidays.some((holiday) => holiday.observed.year === 2027)).toBe(true);
      }
    }
  });
});

describe('holidays pages', () => {
  it('has one page per country, with unique paths that resolve', () => {
    expect(HOLIDAY_PAGES).toHaveLength(COUNTRY_CODES.length);
    expect(new Set(HOLIDAY_PAGES.map((page) => page.path)).size).toBe(HOLIDAY_PAGES.length);
    for (const page of HOLIDAY_PAGES) expect(findCountryPage(HOLIDAY_PAGES, page.slug)).toBe(page);
    expect(holidaysPath('DE')).toBe('/holidays/germany');
  });

  it('indexes a page in English and its country language only', () => {
    const spain = holidaysPath('ES');
    expect(isIndexable('en', spain)).toBe(true);
    expect(isIndexable('es', spain)).toBe(true);
    expect(isIndexable('pl', spain)).toBe(false);
    expect(languageAlternates(spain)).toEqual({ en: spain, es: `/es${spain}`, 'x-default': spain });
    expect(isIndexable('pl', '/holidays')).toBe(false);
  });
});
