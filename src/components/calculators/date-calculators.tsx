'use client';

import * as React from 'react';

import { useNumbers, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';
import { formatPlain } from '@/lib/calculators/format';
import {
  HOLIDAY_NAMES,
  addBusinessDays,
  addToDate,
  age,
  businessDaysBetween,
  daysBetween,
  toIsoDate,
  type CalendarDate,
  type DateResult,
} from '@/lib/calculators/time';
import { CALCULATOR_CARD_CLASS, NumberField, ResultHeadline, ResultPanel, ResultRows, Toggle, useNumberField } from './calculator-ui';
import { CheckField, DIRECTIONS, DateField, joinCounts, useCountWords, useDateText, useDateWords } from './time-ui';

// The date calculators: a date plus or minus a span, the days between two dates, an age and
// business days. Fields that start on today fill in once the page runs in the browser.

const nextNewYear = (today: CalendarDate) => toIsoDate({ year: today.year + 1, month: 1, day: 1 });

/** The date a span lands on, with its weekday and how far it is in days. */
function LandingDate({ result }: { result: DateResult }) {
  const t = useT();
  const dates = useDateWords();
  const words = useCountWords();
  return (
    <>
      <ResultHeadline label={msg('Date')} value={dates.longDate(result.date)} />
      <p className="text-sm text-muted-foreground">
        {result.dayCount === 0
          ? t('The same day as the start.')
          : result.dayCount > 0
            ? t('{days} after the start.', { days: words.days(result.dayCount) })
            : t('{days} before the start.', { days: words.days(-result.dayCount) })}
      </p>
      {result.clamped && (
        <p className="text-xs text-muted-foreground">{t('The month it lands in is shorter, so the date is that month’s last day.')}</p>
      )}
    </>
  );
}

export function DateCalculator() {
  const start = useDateText();
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const years = useNumberField('');
  const months = useNumberField('');
  const weeks = useNumberField('');
  const days = useNumberField('30');
  const result = addToDate(start.date, { years: years.value, months: months.value, weeks: weeks.value, days: days.value }, direction);

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField id="date-start" label={msg('Start date')} value={start.text} onChange={start.setText} />
        <Toggle label={msg('Then')} options={DIRECTIONS} value={direction} onChange={setDirection} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField id="date-years" label={msg('Years')} field={years} />
        <NumberField id="date-months" label={msg('Months')} field={months} />
        <NumberField id="date-weeks" label={msg('Weeks')} field={weeks} />
        <NumberField id="date-days" label={msg('Days')} field={days} />
      </div>
      <ResultPanel empty={result.ok ? undefined : result.message}>{result.ok && <LandingDate result={result} />}</ResultPanel>
    </div>
  );
}

export function DaysBetweenCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const words = useCountWords();
  const start = useDateText();
  const end = useDateText(nextNewYear);
  const [countEndDay, setCountEndDay] = React.useState(false);
  const result = daysBetween(start.date, end.date, countEndDay);

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField id="between-start" label={msg('Start date')} value={start.text} onChange={start.setText} />
        <DateField id="between-end" label={msg('End date')} value={end.text} onChange={end.setText} />
      </div>
      <CheckField id="between-count-end" label={msg('Count the end date too (both dates included)')} checked={countEndDay} onChange={setCountEndDay} />
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={msg('Days')} value={words.days(result.days)} />
            <ResultRows
              rows={[
                { label: msg('In weeks and days'), value: joinCounts(words, [['weeks', result.weeks], ['days', result.weekRest]]) },
                { label: msg('In months and days'), value: joinCounts(words, [['months', result.totalMonths], ['days', result.monthRest]]) },
                result.years > 0 && {
                  label: msg('In years, months and days'),
                  value: joinCounts(words, [['years', result.years], ['months', result.months], ['days', result.monthRest]]),
                },
                { label: msg('In hours'), value: numbers.text(`${formatPlain(result.days * 24, 12)} h`) },
              ]}
            />
            {result.reversed && <p className="text-xs text-muted-foreground">{t('The end date is before the start date, so these are the days back to it.')}</p>}
          </>
        )}
      </ResultPanel>
    </div>
  );
}

export function AgeCalculator() {
  const t = useT();
  const words = useCountWords();
  const dates = useDateWords();
  const birth = useDateText(() => '');
  const on = useDateText();
  const result = age(birth.date, on.date);

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField id="age-birth" label={msg('Date of birth')} value={birth.text} onChange={birth.setText} />
        <DateField id="age-on" label={msg('Age on')} value={on.text} onChange={on.setText} hint={msg('Today, or any other date.')} />
      </div>
      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={msg('Age')} value={joinCounts(words, [['years', result.years], ['months', result.months], ['days', result.days]])} />
            <ResultRows
              rows={[
                { label: msg('In months and days'), value: joinCounts(words, [['months', result.totalMonths], ['days', result.days]]) },
                { label: msg('In weeks and days'), value: joinCounts(words, [['weeks', result.totalWeeks], ['days', result.weekRest]]) },
                { label: msg('In days'), value: words.days(result.totalDays) },
                { label: msg('Born on a'), value: dates.weekday(result.bornOn) },
                {
                  label: msg('Next birthday'),
                  value: result.birthdayToday
                    ? t('Today: happy birthday!')
                    : t('{date}, in {days} ({age})', {
                        date: dates.longDate(result.nextBirthday),
                        days: words.days(result.daysToBirthday),
                        age: words.years(result.nextAge),
                      }),
                },
              ]}
            />
            {birth.date?.month === 2 && birth.date.day === 29 && (
              <p className="text-xs text-muted-foreground">
                {t('This calculator counts someone born on 29 February a year older on 28 February in years without that day.')}
              </p>
            )}
          </>
        )}
      </ResultPanel>
    </div>
  );
}

type BusinessMode = 'between' | 'add';
const BUSINESS_MODES = [
  { key: 'between', label: msg('Business days between dates') },
  { key: 'add', label: msg('Add business days to a date') },
] as const;

export function BusinessDaysCalculator() {
  const t = useT();
  const words = useCountWords();
  const dates = useDateWords();
  const [mode, setMode] = React.useState<BusinessMode>('between');
  const start = useDateText();
  const end = useDateText(nextNewYear);
  const [countStartDay, setCountStartDay] = React.useState(false);
  const [skipHolidays, setSkipHolidays] = React.useState(true);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const count = useNumberField('10');

  // Only the mode on show is worked out: a long count or a far end date walks many days.
  const between = mode === 'between' ? businessDaysBetween(start.date, end.date, { countStartDay, skipHolidays }) : null;
  const added = mode === 'add' ? addBusinessDays(start.date, count.value === null ? null : direction * count.value, { skipHolidays }) : null;
  const holidayToggle = <CheckField id="business-holidays" label={msg('Skip US federal holidays (observed days)')} checked={skipHolidays} onChange={setSkipHolidays} />;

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
            {holidayToggle}
          </div>
          <ResultPanel empty={between.ok ? undefined : between.message}>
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
            {holidayToggle}
            <ResultPanel empty={added.ok ? undefined : added.message}>{added.ok && <LandingDate result={added} />}</ResultPanel>
          </>
        )
      )}
    </div>
  );
}
