'use client';

import * as React from 'react';

import { useLocale, useT } from '@/i18n/hooks';
import { useLocaleRouter } from '@/i18n/link';
import { msg } from '@/i18n/translate';
import { addBusinessDays, businessDaysBetween } from '@/lib/calculators/business-days';
import { HOLIDAY_NAMES, countryRegions, localeHolidayCountry, type CountryCode, type RegionCode } from '@/lib/calculators/holidays';
import { workingDaysPath } from '@/lib/calculators/country-pages';
import { CALCULATOR_CARD_CLASS, NumberField, ResultHeadline, ResultPanel, ResultRows, SelectField, Toggle, useNumberField } from './calculator-ui';
import { CountryPicker } from './country-picker';
import { LandingDate, nextNewYear } from './date-calculators';
import { CheckField, DIRECTIONS, DateField, useCountWords, useDateText, useDateWords } from './time-ui';

// The business days calculator: business days between two dates, or a number of them added to a
// date, skipping weekends and the chosen country's public holidays. Apart from the other date
// calculators so only this page loads the holidays and the country picker.

type BusinessMode = 'between' | 'add';
const BUSINESS_MODES = [
  { key: 'between', label: msg('Business days between dates') },
  { key: 'add', label: msg('Add business days to a date') },
] as const;

/** A country page's year: its first and last day, both counted, in its country. */
type BusinessDaysPreset = { start: string; end: string; country: CountryCode };

export function BusinessDaysCalculator({ preset }: { preset?: BusinessDaysPreset }) {
  const t = useT();
  const words = useCountWords();
  const dates = useDateWords();
  const [mode, setMode] = React.useState<BusinessMode>('between');
  const start = useDateText(preset?.start);
  const end = useDateText(preset?.end ?? nextNewYear);
  const [countStartDay, setCountStartDay] = React.useState(Boolean(preset));
  const [skipHolidays, setSkipHolidays] = React.useState(true);
  const { locale } = useLocale();
  const router = useLocaleRouter();
  const [country, setCountry] = React.useState<CountryCode>(() => preset?.country ?? localeHolidayCountry(locale));
  const regions = countryRegions(country);
  const [region, setRegion] = React.useState<RegionCode | undefined>(() => countryRegions(country)?.[0].key);
  const holidays = { skipHolidays, country, region };
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const count = useNumberField('10');

  // Only the mode on show is worked out: a long count or a far end date walks many days.
  const between = mode === 'between' ? businessDaysBetween(start.date, end.date, { ...holidays, countStartDay }) : null;
  const added = mode === 'add' ? addBusinessDays(start.date, count.value === null ? null : direction * count.value, holidays) : null;
  const holidayFields = (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <CountryPicker
          id="business-country"
          value={country}
          // Another country opens its page, with its year, holidays and sources; the calculator
          // shows it at once while the page loads.
          onChange={(next) => {
            setCountry(next);
            setRegion(countryRegions(next)?.[0].key);
            if (next !== preset?.country) router.push(workingDaysPath(next), { scroll: false });
          }}
        />
        {/* Place names, some the same in every language (Schleswig-Holstein). */}
        {regions && (
          <div translate="no">
            <SelectField id="business-region" label={msg('Region')} value={region!} onChange={setRegion} options={regions} />
          </div>
        )}
      </div>
      <CheckField id="business-holidays" label={msg('Skip public holidays')} checked={skipHolidays} onChange={setSkipHolidays} />
    </div>
  );

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label={msg('Calculate')} options={BUSINESS_MODES} value={mode} onChange={setMode} />
      {between ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField id="business-start" label={msg('Start date')} value={start.text} onChange={start.setText} />
            <DateField id="business-end" label={msg('End date')} value={end.text} onChange={end.setText} />
          </div>
          <div className="space-y-2">
            <CheckField id="business-count-start" label={msg('Count the start date too')} checked={countStartDay} onChange={setCountStartDay} />
          </div>
          {holidayFields}
          <ResultPanel empty={between.ok ? undefined : between}>
            {between.ok && (
              <>
                <ResultHeadline label={msg('Business days')} value={words.businessDays(between.businessDays)} />
                <ResultRows
                  rows={[
                    { label: msg('Calendar days'), value: words.days(between.calendarDays) },
                    { label: msg('Weekend days'), value: words.days(between.weekendDays) },
                    skipHolidays && { label: msg('Holidays on weekdays'), value: words.days(between.holidays.length) },
                  ]}
                />
                {between.holidays.length > 0 && (
                  <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {between.holidays.map((holiday) => (
                      <li key={`${holiday.key}-${holiday.observed.year}-${holiday.observed.month}-${holiday.observed.day}`}>
                        {t('{holiday}: {date}', { holiday: t(HOLIDAY_NAMES[holiday.key]), date: dates.longDate(holiday.observed) })}
                      </li>
                    ))}
                  </ul>
                )}
                {between.reversed && <p className="text-xs text-muted-foreground">{t('The end date is before the start date, so these are the days back to it.')}</p>}
              </>
            )}
          </ResultPanel>
        </>
      ) : (
        added && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <DateField id="business-from" label={msg('Start date')} value={start.text} onChange={start.setText} />
              <Toggle label={msg('Then')} options={DIRECTIONS} value={direction} onChange={setDirection} />
            </div>
            <NumberField id="business-count" label={msg('Business days')} field={count} />
            {holidayFields}
            <ResultPanel empty={added.ok ? undefined : added}>{added.ok && <LandingDate result={added} />}</ResultPanel>
          </>
        )
      )}
    </div>
  );
}
