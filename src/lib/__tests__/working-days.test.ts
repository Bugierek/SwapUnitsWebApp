import { describe, expect, it } from 'vitest';

import { COUNTRY_CODES } from '@/lib/calculators/holidays';
import { COUNTRY_HOLIDAY_SOURCES, HOLIDAY_SOURCES } from '@/lib/calculators/sources';
import {
  busiestAndQuietestMonths,
  polishWorkingHours,
  workingDaysInYear,
} from '@/lib/calculators/working-days';
import { WORKING_DAYS_PAGES, findCountryPage, workingDaysPath } from '@/lib/calculators/country-pages';
import { LOCALE_PATHS, isIndexable, languageAlternates } from '@/i18n/rollout';

describe('working days in a year', () => {
  // Poland 2027, counted by hand: 261 days Monday to Friday; holidays on weekdays 1 and 6 Jan,
  // 29 Mar, 3 and 27 May, 1 and 11 Nov, 24 Dec; on Saturdays 1 May and 25 Dec.
  const poland = workingDaysInYear(2027, 'PL');

  it('counts Poland 2027 by month, quarter and year', () => {
    expect(poland.weekdays).toBe(261);
    expect(poland.months.map((month) => month.workingDays)).toEqual([19, 20, 22, 22, 19, 22, 22, 22, 22, 21, 20, 22]);
    expect(poland.quarters.map((quarter) => quarter.workingDays)).toEqual([61, 63, 66, 63]);
    expect(poland.total).toEqual({ workingDays: 253, holidaysOnWeekdays: 8, hours: 2008 });
  });

  it('lowers the Polish working time for a holiday on a Saturday (art. 130 § 2)', () => {
    // May 2027: 21 weekdays; 1 May (Saturday), 3 May and 27 May lower it, Pentecost (Sunday) doesn't.
    expect(poland.months[4]).toEqual({ workingDays: 19, holidaysOnWeekdays: 2, hours: 144 });
    // December 2027: 25 December is a Saturday.
    expect(poland.months[11]).toEqual({ workingDays: 22, holidaysOnWeekdays: 1, hours: 168 });
    expect(poland.months.map((month) => month.hours)).toEqual([152, 160, 176, 176, 144, 176, 176, 176, 176, 168, 160, 168]);
  });

  it('counts art. 130 § 1: 40 hours a full week, 8 a remaining weekday', () => {
    const none: never[] = [];
    // 7 days from a Wednesday: one full week.
    expect(polishWorkingHours({ year: 2027, month: 9, day: 1 }, { year: 2027, month: 9, day: 7 }, none)).toBe(40);
    // A Saturday and Sunday alone: no weekdays.
    expect(polishWorkingHours({ year: 2027, month: 9, day: 4 }, { year: 2027, month: 9, day: 5 }, none)).toBe(0);
    // Any span: 8 hours a weekday.
    expect(polishWorkingHours({ year: 2027, month: 1, day: 1 }, { year: 2027, month: 12, day: 31 }, none)).toBe(261 * 8);
  });

  it('gives hours for Poland only', () => {
    expect(workingDaysInYear(2027, 'US').total.hours).toBeUndefined();
    expect(workingDaysInYear(2027, 'DE').months.every((month) => month.hours === undefined)).toBe(true);
  });

  it('counts the US federal holidays observed on weekdays', () => {
    // 2027: 261 weekdays; all 11 federal holidays are observed on weekdays (Independence Day on
    // Monday 5 July, Christmas on Friday 24 December, New Year's Day 2028 on Friday 31 December).
    const us = workingDaysInYear(2027, 'US');
    expect(us.total.holidaysOnWeekdays).toBe(12);
    expect(us.total.workingDays).toBe(249);
  });

  it('adds the months up to the quarters and the year', () => {
    for (const country of COUNTRY_CODES) {
      const summary = workingDaysInYear(2027, country);
      const months = summary.months.reduce((total, month) => total + month.workingDays, 0);
      expect(summary.quarters.reduce((total, quarter) => total + quarter.workingDays, 0)).toBe(months);
      expect(summary.total.workingDays).toBe(months);
      expect(summary.total.workingDays).toBe(summary.weekdays - summary.total.holidaysOnWeekdays);
    }
  });

  it('finds the busiest and quietest months', () => {
    // Seven months tie at 22 days and two at 19: every one is named.
    expect(busiestAndQuietestMonths(poland)).toEqual({ most: [3, 4, 6, 7, 8, 9, 12], fewest: [1, 5] });
  });
});

describe('working days pages', () => {
  it('has one page per country, with unique paths that resolve', () => {
    expect(WORKING_DAYS_PAGES).toHaveLength(COUNTRY_CODES.length);
    expect(new Set(WORKING_DAYS_PAGES.map((page) => page.path)).size).toBe(WORKING_DAYS_PAGES.length);
    for (const page of WORKING_DAYS_PAGES) {
      expect(page.path).toMatch(/^\/calculators\/business-days\/[a-z-]+$/);
      expect(findCountryPage(WORKING_DAYS_PAGES, page.slug)).toBe(page);
    }
    expect(workingDaysPath('PL')).toBe('/calculators/business-days/poland');
    expect(findCountryPage(WORKING_DAYS_PAGES, 'polska')).toBeUndefined();
  });

  it('indexes a page in English and its country language only', () => {
    const poland = workingDaysPath('PL');
    expect(isIndexable('en', poland)).toBe(true);
    expect(isIndexable('pl', poland)).toBe(true);
    expect(isIndexable('fr', poland)).toBe(false);
    expect(languageAlternates(poland)).toEqual({ en: poland, pl: `/pl${poland}`, 'x-default': poland });
    expect(isIndexable('es', workingDaysPath('MX'))).toBe(true);
    expect(isIndexable('pt', workingDaysPath('BR'))).toBe(true);
    expect(isIndexable('pl', workingDaysPath('DE'))).toBe(false);
    expect(languageAlternates(workingDaysPath('US'))).toBeNull();
    // Eight countries have a language of their own, each with a working days and a holidays page.
    expect(LOCALE_PATHS.size).toBe(16);
  });

  it('cites every country and keeps the calculator sources whole', () => {
    for (const country of COUNTRY_CODES) expect(COUNTRY_HOLIDAY_SOURCES[country].length).toBeGreaterThan(0);
    expect(new Set(HOLIDAY_SOURCES).size).toBe(HOLIDAY_SOURCES.length);
  });
});

describe('the holidays listed', () => {
  it('lists a holiday observed in the year from the next one', () => {
    const us = workingDaysInYear(2027, 'US').holidays;
    expect(us).toHaveLength(12);
    expect(us.at(-1)).toMatchObject({ key: 'new-year', date: { year: 2028, month: 1, day: 1 }, observed: { year: 2027, month: 12, day: 31 } });
    expect(workingDaysInYear(2027, 'PL').holidays).toHaveLength(14);
  });
});
