import { describe, expect, it } from 'vitest';

import { expectAnswer } from '@/lib/calculators/electrical';
import { addBusinessDays, businessDaysBetween } from '@/lib/calculators/business-days';
import { COUNTRY_CODES, countryRegions, easterSunday, holidayCalendar, publicHolidays, type CountryCode, type RegionCode } from '@/lib/calculators/holidays';
import { parseIsoDate, toIsoDate, type CalendarDate } from '@/lib/calculators/time';

// The public holidays against the official lists (sources.ts) and dates worked out from the laws.
// Dates are the days observed, in date order.

const d = (text: string): CalendarDate => parseIsoDate(text)!;
const observed = (year: number, country: CountryCode, region?: RegionCode) =>
  publicHolidays(year, country, region)
    .map((holiday) => toIsoDate(holiday.observed))
    .sort();
const keyed = (year: number, country: CountryCode, region?: RegionCode) =>
  Object.fromEntries(publicHolidays(year, country, region).map((holiday) => [holiday.key, toIsoDate(holiday.observed)]));
/** Every date of a year whose day isn't a Sunday (lists that leave out holidays on Sundays). */
const notSunday = (dates: string[]) => dates.filter((date) => new Date(`${date}T00:00:00Z`).getUTCDay() !== 0);

describe('Easter (Gregorian computus)', () => {
  it('gives known Easter Sundays', () => {
    const known = ['1818-03-22', '1943-04-25', '2000-04-23', '2008-03-23', '2011-04-24', '2019-04-21', '2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25', '2285-03-22'];
    known.forEach((date) => expect(toIsoDate(easterSunday(Number(date.slice(0, 4))))).toBe(date));
  });

  it('always falls on a Sunday between 22 March and 25 April', () => {
    for (let year = 1583; year <= 3000; year += 1) {
      const easter = easterSunday(year);
      expect(new Date(Date.UTC(year, easter.month - 1, easter.day)).getUTCDay()).toBe(0);
      const monthDay = easter.month * 100 + easter.day;
      expect(monthDay >= 322 && monthDay <= 425).toBe(true);
    }
  });
});

describe('official lists, 2026 and 2027', () => {
  // gov.uk/bank-holidays.json, fetched 2026-12-10. Scotland's one-off World Cup bank holiday
  // (15 June 2026) is left out, as all one-off holidays are.
  it('United Kingdom (gov.uk)', () => {
    expect(observed(2026, 'GB', 'england-wales')).toEqual(['2026-01-01', '2026-04-03', '2026-04-06', '2026-05-04', '2026-05-25', '2026-08-31', '2026-12-25', '2026-12-28']);
    expect(observed(2027, 'GB', 'england-wales')).toEqual(['2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28']);
    expect(observed(2026, 'GB', 'scotland')).toEqual(['2026-01-01', '2026-01-02', '2026-04-03', '2026-05-04', '2026-05-25', '2026-08-03', '2026-11-30', '2026-12-25', '2026-12-28']);
    expect(observed(2027, 'GB', 'scotland')).toEqual(['2027-01-01', '2027-01-04', '2027-03-26', '2027-05-03', '2027-05-31', '2027-08-02', '2027-11-30', '2027-12-27', '2027-12-28']);
    expect(observed(2026, 'GB', 'northern-ireland')).toEqual(['2026-01-01', '2026-03-17', '2026-04-03', '2026-04-06', '2026-05-04', '2026-05-25', '2026-07-13', '2026-08-31', '2026-12-25', '2026-12-28']);
    expect(observed(2027, 'GB', 'northern-ireland')).toEqual(['2027-01-01', '2027-03-17', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-07-12', '2027-08-30', '2027-12-27', '2027-12-28']);
  });

  it('United States (5 U.S.C. 6103, observed days)', () => {
    expect(observed(2026, 'US')).toEqual(['2026-01-01', '2026-01-19', '2026-02-16', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-10-12', '2026-11-11', '2026-11-26', '2026-12-25']);
  });

  // The Act of 18 January 1951 as consolidated in 2025 (Sundays included, as the Act lists them).
  it('Poland', () => {
    expect(observed(2026, 'PL')).toEqual(['2026-01-01', '2026-01-06', '2026-04-05', '2026-04-06', '2026-05-01', '2026-05-03', '2026-05-24', '2026-06-04', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-24', '2026-12-25', '2026-12-26']);
    expect(observed(2027, 'PL')).toEqual(['2027-01-01', '2027-01-06', '2027-03-28', '2027-03-29', '2027-05-01', '2027-05-03', '2027-05-16', '2027-05-27', '2027-08-15', '2027-11-01', '2027-11-11', '2027-12-24', '2027-12-25', '2027-12-26']);
  });

  // service-public.gouv.fr F2405 (cas général).
  it('France', () => {
    expect(observed(2026, 'FR')).toEqual(['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-08', '2026-05-14', '2026-05-25', '2026-07-14', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25']);
    expect(observed(2027, 'FR')).toEqual(['2027-01-01', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-08', '2027-05-17', '2027-07-14', '2027-08-15', '2027-11-01', '2027-11-11', '2027-12-25']);
  });

  // The BOE's yearly lists mark the national holidays no region may replace; they leave out the
  // ones that fall on a Sunday (1 November and 6 December 2026, 15 August 2027).
  it('Spain (BOE)', () => {
    expect(notSunday(observed(2026, 'ES'))).toEqual(['2026-01-01', '2026-01-06', '2026-04-03', '2026-05-01', '2026-08-15', '2026-10-12', '2026-12-08', '2026-12-25']);
    expect(notSunday(observed(2027, 'ES'))).toEqual(['2027-01-01', '2027-01-06', '2027-03-26', '2027-05-01', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25']);
  });

  // Ley Federal del Trabajo art. 74; 2027 has no transfer of the Executive Power (2024, 2030).
  it('Mexico', () => {
    expect(observed(2026, 'MX')).toEqual(['2026-01-01', '2026-02-02', '2026-03-16', '2026-05-01', '2026-09-16', '2026-11-16', '2026-12-25']);
    expect(observed(2027, 'MX')).toEqual(['2027-01-01', '2027-02-01', '2027-03-15', '2027-05-01', '2027-09-16', '2027-11-15', '2027-12-25']);
  });

  // Ley 51 de 1983 (no yearly list is published; these follow the law's own dates and Mondays).
  it('Colombia', () => {
    expect(observed(2026, 'CO')).toEqual([
      '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-18', '2026-06-08', '2026-06-15',
      '2026-06-29', '2026-07-20', '2026-08-07', '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
    ]);
    expect(observed(2027, 'CO')).toEqual([
      '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-10', '2027-05-31', '2027-06-07',
      '2027-07-05', '2027-07-20', '2027-08-07', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25',
    ]);
  });

  // Portaria MGI 11.460/2025 for 2026; 2027 from the laws (its list isn't out yet).
  it('Brazil', () => {
    expect(observed(2026, 'BR')).toEqual(['2026-01-01', '2026-04-03', '2026-04-21', '2026-05-01', '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25']);
    expect(observed(2027, 'BR')).toEqual(['2027-01-01', '2027-03-26', '2027-04-21', '2027-05-01', '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-11-20', '2027-12-25']);
  });

  // Código do Trabalho art. 234.1.
  it('Portugal', () => {
    expect(observed(2026, 'PT')).toEqual(['2026-01-01', '2026-04-03', '2026-04-05', '2026-04-25', '2026-05-01', '2026-06-04', '2026-06-10', '2026-08-15', '2026-10-05', '2026-11-01', '2026-12-01', '2026-12-08', '2026-12-25']);
    expect(observed(2027, 'PT')).toEqual(['2027-01-01', '2027-03-26', '2027-03-28', '2027-04-25', '2027-05-01', '2027-05-27', '2027-06-10', '2027-08-15', '2027-10-05', '2027-11-01', '2027-12-01', '2027-12-08', '2027-12-25']);
  });

  // The CRA's 2026 list, less Easter Monday (not a Canada Labour Code general holiday).
  it('Canada (federal)', () => {
    expect(observed(2026, 'CA')).toEqual(['2026-01-01', '2026-04-03', '2026-05-18', '2026-07-01', '2026-09-07', '2026-09-30', '2026-10-12', '2026-11-11', '2026-12-25', '2026-12-26']);
    expect(observed(2027, 'CA')).toEqual(['2027-01-01', '2027-03-26', '2027-05-24', '2027-07-01', '2027-09-06', '2027-09-30', '2027-10-11', '2027-11-11', '2027-12-25', '2027-12-26']);
  });

  // Victoria's Public Holidays Act 1993 s. 6 (the AFL Grand Final Friday is left out) and
  // Tasmania's Statutory Holidays Act 2000 s. 4.
  it('Australia (Victoria, Tasmania)', () => {
    expect(observed(2026, 'AU', 'vic')).toEqual(['2026-01-01', '2026-01-26', '2026-03-09', '2026-04-03', '2026-04-04', '2026-04-05', '2026-04-06', '2026-04-25', '2026-06-08', '2026-11-03', '2026-12-25', '2026-12-28']);
    expect(observed(2027, 'AU', 'vic')).toEqual(['2027-01-01', '2027-01-26', '2027-03-08', '2027-03-26', '2027-03-27', '2027-03-28', '2027-03-29', '2027-04-25', '2027-06-14', '2027-11-02', '2027-12-27', '2027-12-28']);
    expect(observed(2026, 'AU', 'tas')).toEqual(['2026-01-01', '2026-01-26', '2026-03-09', '2026-04-03', '2026-04-06', '2026-04-25', '2026-06-08', '2026-12-25', '2026-12-28']);
    expect(observed(2027, 'AU', 'tas')).toEqual(['2027-01-01', '2027-01-26', '2027-03-08', '2027-03-26', '2027-03-28', '2027-03-29', '2027-04-25', '2027-06-14', '2027-12-27', '2027-12-28']);
  });

  // The DoPT's office memoranda for 2026 and 2027.
  it('India (national holidays)', () => {
    expect(observed(2026, 'IN')).toEqual(['2026-01-26', '2026-08-15', '2026-10-02']);
    expect(observed(2027, 'IN')).toEqual(['2027-01-26', '2027-08-15', '2027-10-02']);
  });

  // The states' holiday laws.
  it('Germany', () => {
    const common2026 = ['2026-01-01', '2026-04-03', '2026-04-06', '2026-05-01', '2026-05-14', '2026-05-25', '2026-10-03', '2026-12-25', '2026-12-26'];
    expect(observed(2026, 'DE')).toEqual(common2026);
    expect(observed(2026, 'DE', 'BY')).toEqual([...common2026, '2026-01-06', '2026-06-04', '2026-11-01'].sort());
    expect(observed(2026, 'DE', 'BE')).toEqual([...common2026, '2026-03-08'].sort());
    expect(observed(2026, 'DE', 'SN')).toEqual([...common2026, '2026-10-31', '2026-11-18'].sort());
    expect(observed(2026, 'DE', 'TH')).toEqual([...common2026, '2026-09-20', '2026-10-31'].sort());
    expect(observed(2026, 'DE', 'SL')).toEqual([...common2026, '2026-06-04', '2026-08-15', '2026-11-01'].sort());
    expect(observed(2026, 'DE', 'BB')).toEqual([...common2026, '2026-04-05', '2026-05-24', '2026-10-31'].sort());
    expect(observed(2027, 'DE', 'SN')).toEqual(['2027-01-01', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17', '2027-10-03', '2027-10-31', '2027-11-17', '2027-12-25', '2027-12-26']);
    expect(observed(2027, 'DE', 'NW')).toEqual(['2027-01-01', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17', '2027-05-27', '2027-10-03', '2027-11-01', '2027-12-25', '2027-12-26']);
  });

  // Legge 260/1949 as amended.
  it('Italy', () => {
    expect(observed(2026, 'IT')).toEqual(['2026-01-01', '2026-01-06', '2026-04-06', '2026-04-25', '2026-05-01', '2026-06-02', '2026-08-15', '2026-10-04', '2026-11-01', '2026-12-08', '2026-12-25', '2026-12-26']);
    expect(observed(2027, 'IT')).toEqual(['2027-01-01', '2027-01-06', '2027-03-29', '2027-04-25', '2027-05-01', '2027-06-02', '2027-08-15', '2027-10-04', '2027-11-01', '2027-12-08', '2027-12-25', '2027-12-26']);
  });

  // rijksoverheid.nl's list, less Easter Sunday and Whit Sunday (not in the Algemene termijnenwet).
  it('Netherlands', () => {
    expect(observed(2026, 'NL')).toEqual(['2026-01-01', '2026-04-03', '2026-04-06', '2026-04-27', '2026-05-05', '2026-05-14', '2026-05-25', '2026-12-25', '2026-12-26']);
    expect(observed(2027, 'NL')).toEqual(['2027-01-01', '2027-03-26', '2027-03-29', '2027-04-27', '2027-05-05', '2027-05-06', '2027-05-17', '2027-12-25', '2027-12-26']);
  });

  // The ten holidays, on their own dates (replacement days are set per sector or company).
  it('Belgium', () => {
    expect(observed(2026, 'BE')).toEqual(['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-14', '2026-05-25', '2026-07-21', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25']);
    expect(observed(2027, 'BE')).toEqual(['2027-01-01', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17', '2027-07-21', '2027-08-15', '2027-11-01', '2027-11-11', '2027-12-25']);
  });
});

describe('weekend rules', () => {
  it('gives the UK a substitute weekday, the next one not already a holiday (gov.uk, 2021–22)', () => {
    expect(observed(2021, 'GB').filter((date) => date >= '2021-12-01')).toEqual(['2021-12-27', '2021-12-28']);
    expect(observed(2022, 'GB').filter((date) => date < '2022-02-01')).toEqual(['2022-01-03']);
    expect(observed(2022, 'GB', 'scotland').filter((date) => date < '2022-02-01')).toEqual(['2022-01-03', '2022-01-04']);
  });

  it('moves Colombia’s Emiliani holidays to the next Monday, Sundays included', () => {
    expect(keyed(2028, 'CO')['st-joseph']).toBe('2028-03-20'); // 19 March 2028 is a Sunday
    expect(keyed(2026, 'CO')['sts-peter-paul']).toBe('2026-06-29'); // already a Monday
    expect(keyed(2026, 'CO').boyaca).toBe('2026-08-07'); // not an Emiliani holiday
  });

  it('moves Canada Day to 2 July and King’s Day to 26 April when they fall on a Sunday', () => {
    expect(keyed(2029, 'CA')['canada-day']).toBe('2029-07-02');
    expect(keyed(2031, 'NL')['kings-day']).toBe('2031-04-26');
  });

  it('keeps Anzac Day and the Easter weekend where they fall in Australia', () => {
    expect(keyed(2027, 'AU', 'vic').anzac).toBe('2027-04-25');
    expect(keyed(2027, 'AU', 'vic')['easter-saturday']).toBe('2027-03-27');
    // New Year's Day 2028 is a Saturday: the Monday after.
    expect(keyed(2028, 'AU', 'tas')['new-year']).toBe('2028-01-03');
  });

  it('counts only holidays on weekdays', () => {
    // 15 August 2026 is a Saturday in France; August 2026 has 21 weekdays.
    expect(expectAnswer(businessDaysBetween(d('2026-08-01'), d('2026-08-31'), { countStartDay: true, skipHolidays: true, country: 'FR' })).businessDays).toBe(21);
    // Poland, December 2026: 23 weekdays less Christmas Eve and Christmas Day.
    const december = expectAnswer(businessDaysBetween(d('2026-12-01'), d('2026-12-31'), { countStartDay: true, skipHolidays: true, country: 'PL' }));
    expect(december.businessDays).toBe(21);
    expect(december.holidays.map((holiday) => holiday.key)).toEqual(['christmas-eve', 'christmas']);
    expect(expectAnswer(addBusinessDays(d('2026-12-23'), 1, { skipHolidays: true, country: 'PL' })).date).toEqual(d('2026-12-28'));
  });
});

describe('years', () => {
  it('starts every calendar at its first year and refuses earlier dates', () => {
    COUNTRY_CODES.forEach((key) => {
      (countryRegions(key)?.map((region) => region.key) ?? [undefined]).forEach((region) => {
        const { fromYear } = holidayCalendar(key, region);
        expect(publicHolidays(fromYear - 1, key, region)).toEqual([]);
        expect(publicHolidays(fromYear, key, region).length).toBeGreaterThan(0);
        const early = { year: fromYear - 1, month: 6, day: 1 };
        expect(businessDaysBetween(early, { year: fromYear, month: 6, day: 1 }, { skipHolidays: true, country: key, region }).ok).toBe(false);
        expect(businessDaysBetween(early, { year: fromYear, month: 6, day: 1 }, { country: key, region }).ok).toBe(true);
      });
    });
  });

  it('applies each law from the year it took effect', () => {
    const has = (year: number, country: CountryCode, key: string, region?: RegionCode) => key in keyed(year, country, region);
    expect([has(2010, 'PL', 'epiphany'), has(2011, 'PL', 'epiphany')]).toEqual([false, true]);
    expect([has(2024, 'PL', 'christmas-eve'), has(2025, 'PL', 'christmas-eve')]).toEqual([false, true]);
    expect([has(2023, 'BR', 'black-consciousness'), has(2024, 'BR', 'black-consciousness')]).toEqual([false, true]);
    expect([has(2020, 'US', 'juneteenth'), has(2021, 'US', 'juneteenth')]).toEqual([false, true]);
    expect([has(2025, 'IT', 'st-francis'), has(2026, 'IT', 'st-francis')]).toEqual([false, true]);
    expect([has(2017, 'DE', 'reformation', 'HH'), has(2018, 'DE', 'reformation', 'HH')]).toEqual([false, true]);
    expect([has(2018, 'DE', 'womens-day', 'BE'), has(2019, 'DE', 'womens-day', 'BE')]).toEqual([false, true]);
    expect([has(2022, 'DE', 'womens-day', 'MV'), has(2023, 'DE', 'womens-day', 'MV')]).toEqual([false, true]);
    expect([has(2026, 'AU', 'easter-sunday', 'tas'), has(2027, 'AU', 'easter-sunday', 'tas')]).toEqual([false, true]);
  });

  it('gives Mexico the transfer of the Executive Power every six years', () => {
    expect(keyed(2018, 'MX')['presidential-transfer']).toBe('2018-12-01');
    expect(keyed(2024, 'MX')['presidential-transfer']).toBe('2024-10-01');
    expect(keyed(2030, 'MX')['presidential-transfer']).toBe('2030-10-01');
    expect('presidential-transfer' in keyed(2025, 'MX')).toBe(false);
  });

  it('dates Saxony’s Day of Repentance and Prayer 11 days before the first Sunday of Advent', () => {
    expect([2026, 2027, 2028, 2029, 2030].map((year) => keyed(year, 'DE', 'SN').repentance)).toEqual(['2026-11-18', '2027-11-17', '2028-11-22', '2029-11-21', '2030-11-20']);
  });
});
