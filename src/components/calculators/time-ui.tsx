'use client';

import * as React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useLocale, useNumbers, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';
import { formatPlain } from '@/lib/calculators/format';
import { formatClockTime, parseIsoDate, toIsoDate, toUtcDate, type CalendarDate, type Weekday } from '@/lib/calculators/time';

// Controls and wording shared by the time and date calculators: the browser's own date and time
// pickers (they suit phones best), today's date, dates written in the page's language, and counts
// of days, weeks, months and years with their plural.

/** Today in the visitor's time zone, once the page runs in the browser (null on the server). */
export function useToday(): CalendarDate | null {
  const [today, setToday] = React.useState<CalendarDate | null>(null);
  React.useEffect(() => {
    const now = new Date();
    setToday({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  }, []);
  return today;
}

/** A field's text, filled with `initial(today)` once today is known unless something was typed. */
export function useDateText(initial: (today: CalendarDate) => string = toIsoDate) {
  const today = useToday();
  const [text, setText] = React.useState<string | null>(null);
  const shown = text ?? (today ? initial(today) : '');
  return { text: shown, setText, date: parseIsoDate(shown) };
}

const FIELD_CLASS = 'block w-full';

/** The Add / Subtract choice of the calculators that count forward or back. */
export const DIRECTIONS = [
  { key: 1, label: msg('Add') },
  { key: -1, label: msg('Subtract') },
] as const;

export function DateField({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (value: string) => void; hint?: string }) {
  const t = useT();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {t(label)}
      </label>
      <Input id={id} type="date" min="0001-01-01" max="9999-12-31" value={value} onChange={(event) => onChange(event.target.value)} className={FIELD_CLASS} />
      {hint && <p className="text-xs text-muted-foreground">{t(hint)}</p>}
    </div>
  );
}

export function TimeField({ id, label, value, onChange, step }: { id: string; label: string; value: string; onChange: (value: string) => void; step?: number }) {
  const t = useT();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {t(label)}
      </label>
      <Input id={id} type="time" step={step} value={value} onChange={(event) => onChange(event.target.value)} className={FIELD_CLASS} />
    </div>
  );
}

export function CheckField({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <label htmlFor={id} className="text-sm text-foreground">
        {t(label)}
      </label>
    </div>
  );
}

const dateWordsCache = new Map<string, ReturnType<typeof buildDateWords>>();

/** Dates, weekdays and times of day in the page's language (12-hour clock in English, 24-hour otherwise). */
export function useDateWords() {
  const { intlLocale, locale } = useLocale();
  // One set of formatters per language, shared by every field and island on the page.
  const key = `${locale} ${intlLocale}`;
  let words = dateWordsCache.get(key);
  if (!words) {
    words = buildDateWords(intlLocale, locale === 'en');
    dateWordsCache.set(key, words);
  }
  return words;
}

function buildDateWords(intlLocale: string, hour12: boolean) {
  const full = new Intl.DateTimeFormat(intlLocale, { dateStyle: 'full', timeZone: 'UTC' });
  const dayAndMonth = new Intl.DateTimeFormat(intlLocale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  // 4 January 1970 was a Sunday, the day numbered 0.
  const names = (style: 'long' | 'short') => {
    const format = new Intl.DateTimeFormat(intlLocale, { weekday: style, timeZone: 'UTC' });
    return Array.from({ length: 7 }, (_, index) => format.format(new Date(Date.UTC(1970, 0, 4 + index))));
  };
  const weekdayNames = names('long');
  const shortWeekdayNames = names('short');
  return {
    longDate: (date: CalendarDate) => full.format(toUtcDate(date)),
    /** "Fri, Jan 1": for lists under a year's heading. */
    dayAndMonth: (date: CalendarDate) => dayAndMonth.format(toUtcDate(date)),
    weekday: (day: Weekday) => weekdayNames[day],
    shortWeekday: (day: Weekday) => shortWeekdayNames[day],
    clock: (secondsOfDay: number) => formatClockTime(secondsOfDay, hour12),
  };
}

/** "364 days", "1 week": a count with its word, the number in the page's format. */
export function useCountWords() {
  const t = useT();
  const numbers = useNumbers();
  return React.useMemo(() => {
    const vars = (count: number) => ({ count: formatPlain(count, 12) });
    return {
      years: (count: number) => numbers.text(t.plural(count, '{count} year', '{count} years', vars(count))),
      months: (count: number) => numbers.text(t.plural(count, '{count} month', '{count} months', vars(count))),
      weeks: (count: number) => numbers.text(t.plural(count, '{count} week', '{count} weeks', vars(count))),
      days: (count: number) => numbers.text(t.plural(count, '{count} day', '{count} days', vars(count))),
      hours: (count: number) => numbers.text(t.plural(count, '{count} hour', '{count} hours', vars(count))),
      minutes: (count: number) => numbers.text(t.plural(count, '{count} minute', '{count} minutes', vars(count))),
      seconds: (count: number) => numbers.text(t.plural(count, '{count} second', '{count} seconds', vars(count))),
      businessDays: (count: number) => numbers.text(t.plural(count, '{count} business day', '{count} business days', vars(count))),
    };
  }, [t, numbers]);
}

export type CountUnit = keyof ReturnType<typeof useCountWords>;

/** The parts that aren't zero, joined: "1 year, 2 months, 3 days" (or the last part alone, "0 days"). */
export function joinCounts(words: ReturnType<typeof useCountWords>, parts: ReadonlyArray<[CountUnit, number]>, separator = ', '): string {
  const shown = parts.filter(([, count]) => count !== 0);
  const kept = shown.length > 0 ? shown : parts.slice(-1);
  return kept.map(([unit, count]) => words[unit](count)).join(separator);
}

// Islands for the server-rendered pages: worked examples written in the page's language.

export function Count({ unit, count }: { unit: CountUnit; count: number }) {
  return <>{useCountWords()[unit](count)}</>;
}

export function Counts({ parts }: { parts: ReadonlyArray<[CountUnit, number]> }) {
  return <>{joinCounts(useCountWords(), parts)}</>;
}

/** A date written in full, or with `short` as weekday, day and month ("Fri, Jan 1"). */
export function LongDate({ date, short = false }: { date: CalendarDate; short?: boolean }) {
  const words = useDateWords();
  return <>{short ? words.dayAndMonth(date) : words.longDate(date)}</>;
}

export function ClockTime({ seconds }: { seconds: number }) {
  return <>{formatClockTime(seconds, useLocale().locale === 'en')}</>;
}
