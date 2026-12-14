'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import { useLocale, useNumbers, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';
import { daysInMonth, fromDayNumber, isWeekendDay, toDayNumber, weekdayOf, type Weekday } from '@/lib/calculators/calendar';
import { formatPlain } from '@/lib/calculators/format';
import { HOLIDAY_NAMES, countryRegions, localeHolidayCountry, type CountryCode, type Holiday, type RegionCode } from '@/lib/calculators/holidays';
import { parseIsoDate, toIsoDate } from '@/lib/calculators/time';
import { GATHERED_PLANS, planVacation, type VacationBreak, type VacationPlan, type VacationResult } from '@/lib/calculators/vacation-planner';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CALCULATOR_CARD_CLASS, NumberField, ResultHeadline, ResultPanel, ResultRows, SelectField, Toggle, useNumberField } from './calculator-ui';
import { CountryPicker } from './country-picker';
import { DateField, useCountWords, useDateWords } from './time-ui';

// The vacation planner (lib/calculators/vacation-planner): where to take a number of leave days in
// a year for the most days off in a row, around the chosen country's public holidays and the
// visitor's own days off. Every plan as good as the best can be picked from a menu.

const BREAK_LENGTHS = [
  { key: '1', label: msg('Any length') },
  { key: '5', label: msg('5 days or more') },
  { key: '9', label: msg('9 days or more (a week off)') },
  { key: '16', label: msg('16 days or more (two weeks off)') },
] as const;
type BreakLength = (typeof BREAK_LENGTHS)[number]['key'];

const breakKey = (item: VacationBreak) => `${toIsoDate(item.start)}/${toIsoDate(item.end)}`;

export function VacationPlanner({ years }: { years: readonly number[] }) {
  const t = useT();
  const words = useCountWords();
  const dates = useDateWords();
  const numbers = useNumbers();
  const { locale } = useLocale();
  const [country, setCountry] = React.useState<CountryCode>(() => localeHolidayCountry(locale));
  const regions = countryRegions(country);
  const [region, setRegion] = React.useState<RegionCode | undefined>(regions?.[0].key);
  const [year, setYear] = React.useState(String(years[0]));
  const leave = useNumberField('10');
  const [shortest, setShortest] = React.useState<BreakLength>('1');
  // Day numbers, in date order.
  const [ownDays, setOwnDays] = React.useState<number[]>([]);
  // A plan for 60 days takes a few milliseconds more than one for 10: typing stays smooth.
  const leaveDays = React.useDeferredValue(leave.value);

  const result = React.useMemo(
    () =>
      planVacation({
        year: Number(year),
        country,
        region,
        leaveDays,
        ownDaysOff: ownDays.map(fromDayNumber),
        minBreakDays: Number(shortest),
      }),
    [year, country, region, leaveDays, ownDays, shortest],
  );
  // The plan picked from the menu, back to the best one whenever the result changes.
  const [choice, setChoice] = React.useState<{ result: typeof result; index: number }>({ result, index: 0 });
  const index = choice.result === result ? choice.index : 0;
  const plan = result.ok ? result.plans[index] : null;

  const addOwnDay = (text: string) => {
    const date = parseIsoDate(text);
    const day = date && toDayNumber(date);
    if (day !== null && !ownDays.includes(day)) setOwnDays([...ownDays, day].sort((a, b) => a - b));
  };

  return (
    <>
      <div className={CALCULATOR_CARD_CLASS}>
        <div className="grid gap-4 sm:grid-cols-2">
          <CountryPicker
            id="vacation-country"
            value={country}
            onChange={(next) => {
              setCountry(next);
              setRegion(countryRegions(next)?.[0].key);
            }}
          />
          {/* Place names, some the same in every language (Schleswig-Holstein). */}
          {regions && (
            <div translate="no">
              <SelectField id="vacation-region" label={msg('Region')} value={region!} onChange={setRegion} options={regions} />
            </div>
          )}
          <SelectField id="vacation-year" label={msg('Year')} value={year} onChange={setYear} options={years.map((each) => ({ key: String(each), label: String(each) }))} />
          <NumberField id="vacation-leave" label={msg('Leave days to use')} field={leave} />
          <SelectField id="vacation-shortest" label={msg('Shortest break')} value={shortest} onChange={setShortest} options={BREAK_LENGTHS} />
          <div className="space-y-2">
            <DateField
              id="vacation-own"
              label={msg('Your own days off')}
              value=""
              onChange={addOwnDay}
              month={{ year: Number(year), month: 1, day: 1 }}
              hint={msg('Company holidays, Christmas Eve or other days you have off anyway. Each date you pick is added.')}
            />
            {ownDays.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {ownDays.map((day) => (
                  <li key={day}>
                    <button
                      type="button"
                      onClick={() => setOwnDays(ownDays.filter((other) => other !== day))}
                      aria-label={t('Remove {date}', { date: dates.longDate(fromDayNumber(day)) })}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-border/60 bg-background px-3 text-xs font-medium text-foreground transition hover:border-primary/60"
                    >
                      {dates.dayAndMonth(fromDayNumber(day))}
                      <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <ResultPanel empty={result.ok ? undefined : result}>
          {plan && result.ok && (
            <>
              <ResultHeadline label={msg('Days off in your breaks')} value={words.days(plan.daysOff)} />
              <ResultRows
                rows={[
                  { label: msg('Leave days used'), value: words.leaveDays(plan.leaveDays) },
                  { label: msg('Breaks'), value: words.breaks(plan.breaks.length) },
                  { label: msg('Days off per leave day'), value: numbers.text(formatPlain(plan.daysOff / plan.leaveDays, 2)) },
                ]}
              />
              {result.plans.length > 1 && <PlanButtons result={result} index={index} onChange={(next) => setChoice({ result, index: next })} />}
              <YearCalendar year={Number(year)} plan={plan} holidays={result.holidays} ownDays={ownDays} />
              <BreakTable plan={plan} />
            </>
          )}
        </ResultPanel>
      </div>
    </>
  );
}

/**
 * The plans as good as the best, one numbered button each, with what the chosen one has instead of
 * the best plan's breaks.
 */
function PlanButtons({ result, index, onChange }: { result: VacationResult; index: number; onChange: (index: number) => void }) {
  const t = useT();
  const numbers = useNumbers();
  const dates = useDateWords();
  const best = result.plans[0];
  const chosen = result.plans[index];
  const ranges = (breaks: VacationBreak[], others: VacationBreak[]) => {
    const keys = new Set(others.map(breakKey));
    return breaks
      .filter((item) => !keys.has(breakKey(item)))
      .map((item) => dates.dayRange(item.start, item.end))
      .join(', ');
  };
  const note =
    result.tied === null
      ? t('More than {count} plans give as many days off; here are {shown}.', { count: String(GATHERED_PLANS), shown: String(result.plans.length) })
      : result.tied > result.plans.length
        ? t('{count} plans give as many days off; here are {shown}.', { count: String(result.tied), shown: String(result.plans.length) })
        : t.plural(result.tied, '{count} plan gives as many days off.', '{count} plans give as many days off.', { count: String(result.tied) });
  return (
    <div className="space-y-1.5">
      <Toggle
        label={msg('Equally good plans')}
        options={result.plans.map((_, option) => ({ key: option, label: numbers.text(String(option + 1)) }))}
        value={index}
        onChange={onChange}
      />
      <p className="text-xs text-muted-foreground">{numbers.text(note)}</p>
      {index > 0 && (
        <p className="text-sm font-medium text-foreground">
          {t('Plan {number}: {added} instead of {removed}', {
            number: numbers.text(String(index + 1)),
            added: ranges(chosen.breaks, best.breaks),
            removed: ranges(best.breaks, chosen.breaks),
          })}
        </p>
      )}
    </div>
  );
}

const CELL_CLASS = 'px-2 py-2 align-top first:pl-0';

/** The plan's breaks, with the days to take off and the holidays they're built around. */
function BreakTable({ plan }: { plan: VacationPlan }) {
  const t = useT();
  const words = useCountWords();
  const dates = useDateWords();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={CELL_CLASS}>{t('Dates')}</TableHead>
          <TableHead className={CELL_CLASS}>{t('Days off')}</TableHead>
          <TableHead className={CELL_CLASS}>{t('Take off')}</TableHead>
          <TableHead className={CELL_CLASS}>{t('Around')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {plan.breaks.map((item) => {
          const named = [
            ...new Set(item.holidays.map((holiday) => t(HOLIDAY_NAMES[holiday.key]))),
            ...item.ownDays.map((day) => t('your day off on {date}', { date: dates.dayAndMonth(day) })),
          ];
          return (
            <TableRow key={breakKey(item)}>
              <TableCell className={`${CELL_CLASS} whitespace-nowrap font-medium text-foreground`}>{dates.dayRange(item.start, item.end)}</TableCell>
              <TableCell className={`${CELL_CLASS} whitespace-nowrap tabular-nums`}>{words.days(item.days)}</TableCell>
              <TableCell className={CELL_CLASS}>{item.leave.map((day) => dates.dayAndMonth(day)).join(', ')}</TableCell>
              <TableCell className={`${CELL_CLASS} text-xs text-muted-foreground`} translate="no">
                {named.join(', ')}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

const DAY_CLASS = {
  leave: 'bg-primary font-semibold text-primary-foreground',
  holiday: 'bg-amber-200 text-amber-950 dark:bg-amber-500/35 dark:text-amber-50',
  own: 'bg-sky-200 text-sky-950 dark:bg-sky-500/35 dark:text-sky-50',
  inBreak: 'bg-primary/15 text-foreground',
  weekend: 'text-muted-foreground/60',
  working: 'text-foreground',
} as const;

const LEGEND = [
  { kind: 'leave', label: msg('Leave day') },
  { kind: 'holiday', label: msg('Public holiday') },
  { kind: 'own', label: msg('Your day off') },
  { kind: 'inBreak', label: msg('Rest of the break') },
] as const;

/** The year's months with the plan marked; the table below says the same in words. */
function YearCalendar({ year, plan, holidays, ownDays }: { year: number; plan: VacationPlan; holidays: Holiday[]; ownDays: number[] }) {
  const t = useT();
  const dates = useDateWords();
  // Weeks start on the day the date picker's calendar starts them in this language.
  const weekStart = (useLocale().bundle?.dateLocale?.options?.weekStartsOn ?? 0) as Weekday;
  const leave = new Set(plan.breaks.flatMap((item) => item.leave.map(toDayNumber)));
  const inBreak = new Set(plan.breaks.flatMap((item) => Array.from({ length: item.days }, (_, offset) => toDayNumber(item.start) + offset)));
  const holidayDays = new Set(holidays.map((holiday) => toDayNumber(holiday.observed)));
  const own = new Set(ownDays);
  const kindOf = (day: number): keyof typeof DAY_CLASS =>
    leave.has(day) ? 'leave' : holidayDays.has(day) ? 'holiday' : own.has(day) ? 'own' : inBreak.has(day) ? 'inBreak' : isWeekendDay(day) ? 'weekend' : 'working';
  const weekdays = Array.from({ length: 7 }, (_, offset) => ((weekStart + offset) % 7) as Weekday);

  return (
    <div className="space-y-3 rounded-lg border border-border/60 bg-background px-3 py-4" aria-hidden="true">
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        {LEGEND.map(({ kind, label }) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span className={cn('h-3 w-3 rounded-sm', DAY_CLASS[kind])} />
            {t(label)}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, monthIndex) => {
          const month = monthIndex + 1;
          const first = toDayNumber({ year, month, day: 1 });
          const blanks = (weekdayOf({ year, month, day: 1 }) - weekStart + 7) % 7;
          return (
            <div key={month}>
              <p className="mb-1 text-xs font-semibold capitalize text-foreground">{dates.month(month)}</p>
              <div className="grid grid-cols-7 gap-0.5 text-center text-[0.65rem] tabular-nums">
                {weekdays.map((weekday) => (
                  <span key={weekday} className="text-muted-foreground">
                    {dates.narrowWeekday(weekday)}
                  </span>
                ))}
                {Array.from({ length: blanks }, (_, blank) => (
                  <span key={`blank-${blank}`} />
                ))}
                {Array.from({ length: daysInMonth(year, month) }, (_, offset) => (
                  <span key={offset} className={cn('rounded-sm py-0.5', DAY_CLASS[kindOf(first + offset)])}>
                    {offset + 1}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
