'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';
import { useNumbers, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';
import { formatMoney, formatPlain, parseCalculatorNumber } from '@/lib/calculators/format';
import { OVERTIME_AFTER_HOURS, formatDurationClock, parseClockTime, timeCard, type Weekday } from '@/lib/calculators/time';
import { CALCULATOR_CARD_CLASS, ClearButton, NumberField, ResultHeadline, ResultPanel, ResultRows, useNumberField } from './calculator-ui';
import { useDateWords } from './time-ui';

type Row = { start: string; end: string; breakMinutes: string };
const EMPTY: Row = { start: '', end: '', breakMinutes: '' };
// Monday to Sunday.
const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
const WORKDAY: Row = { start: '09:00', end: '17:30', breakMinutes: '30' };
const INITIAL: Row[] = WEEKDAYS.map((day) => (day >= 1 && day <= 5 ? WORKDAY : EMPTY));

const hoursAndMinutes = (seconds: number) => formatDurationClock(seconds).replace(/:00$/, '');
// Narrow padding so a week fits a phone; a missing time or an unreadable break shows in red.
const INPUT_CLASS = 'min-w-0 px-2 aria-[invalid=true]:border-destructive';

export function HoursCalculator() {
  const t = useT();
  const numbers = useNumbers();
  const dates = useDateWords();
  const [rows, setRows] = React.useState<Row[]>(INITIAL);
  const rate = useNumberField('');
  const setRow = (index: number, row: Row) => setRows((current) => current.map((old, i) => (i === index ? row : old)));

  const result = timeCard(
    rows.map((row) => ({ start: parseClockTime(row.start), end: parseClockTime(row.end), breakMinutes: parseCalculatorNumber(row.breakMinutes) })),
    rate.value,
  );
  const money = (value: number) => numbers.text(formatMoney(value));
  const missingTimes = result.ok
    ? result.shifts.flatMap((shift, index) => (shift && 'missing' in shift ? [{ day: dates.weekday(WEEKDAYS[index]), missing: shift.missing }] : []))
    : [];
  const decimalHours = (hours: number) => numbers.text(`${formatPlain(hours, 6)} h`);

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-y-1.5 text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="pr-2 font-semibold">{t('Day')}</th>
              <th scope="col" className="px-1 font-semibold">{t('Clock in')}</th>
              <th scope="col" className="px-1 font-semibold">{t('Clock out')}</th>
              <th scope="col" className="w-16 px-1 font-semibold sm:w-24">{t('Break (min)')}</th>
              <th scope="col" className="hidden pl-2 text-right font-semibold sm:table-cell">{t('Hours')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const name = dates.weekday(WEEKDAYS[index]);
              const shift = result.ok ? result.shifts[index] : null;
              const missing = shift && 'missing' in shift ? shift.missing : null;
              return (
                <tr key={index}>
                  <th scope="row" className="pr-2 text-left font-medium text-foreground">
                    <span className="sm:hidden">{dates.shortWeekday(WEEKDAYS[index])}</span>
                    <span className="hidden sm:inline">{name}</span>
                  </th>
                  <td className="px-1">
                    <Input type="time" aria-label={t('{day}: clock in', { day: name })} value={row.start} onChange={(event) => setRow(index, { ...row, start: event.target.value })} aria-invalid={missing === 'start'} className={INPUT_CLASS} />
                  </td>
                  <td className="px-1">
                    <Input type="time" aria-label={t('{day}: clock out', { day: name })} value={row.end} onChange={(event) => setRow(index, { ...row, end: event.target.value })} aria-invalid={missing === 'end'} className={INPUT_CLASS} />
                  </td>
                  <td className="px-1">
                    <Input
                      type="text"
                      inputMode="numeric"
                      aria-label={t('{day}: break in minutes', { day: name })}
                      value={row.breakMinutes}
                      onChange={(event) => setRow(index, { ...row, breakMinutes: event.target.value })}
                      aria-invalid={row.breakMinutes.trim() !== '' && parseCalculatorNumber(row.breakMinutes) === null}
                      className={INPUT_CLASS}
                    />
                  </td>
                  <td className="hidden pl-2 text-right tabular-nums text-foreground sm:table-cell">
                    {missing ? (
                      <span className="text-xs text-destructive">{missing === 'start' ? t('No clock-in') : t('No clock-out')}</span>
                    ) : shift ? (
                      numbers.text(hoursAndMinutes(shift.seconds))
                    ) : (
                      '–'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Phones have no room for the hours column, where these show on wider screens. */}
      {missingTimes.length > 0 && (
        <ul className="space-y-0.5 text-xs text-destructive sm:hidden">
          {missingTimes.map(({ day, missing }) => (
            <li key={day}>{t('{day}: {problem}', { day, problem: missing === 'start' ? t('No clock-in') : t('No clock-out') })}</li>
          ))}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField id="hours-rate" label={msg('Hourly rate (optional)')} field={rate} placeholder={msg('e.g. 20')} hint={msg('For the pay, with overtime at 1.5 times the rate.')} />
        <div className="flex items-end">
          <ClearButton
            onClick={() => {
              setRows(WEEKDAYS.map(() => EMPTY));
              rate.setText('');
            }}
          />
        </div>
      </div>

      <ResultPanel empty={result.ok ? undefined : result.message}>
        {result.ok && (
          <>
            <ResultHeadline label={msg('Total for the week')} value={hoursAndMinutes(result.totalSeconds)} />
            <ResultRows
              rows={[
                { label: msg('In decimal hours'), value: decimalHours(result.totalHours) },
                { label: msg('Regular hours'), value: decimalHours(result.regularHours) },
                { label: msg('Overtime hours'), value: decimalHours(result.overtimeHours) },
                result.pay && { label: msg('Regular pay'), value: money(result.pay.regular) },
                result.pay && { label: msg('Overtime pay'), value: money(result.pay.overtime) },
                result.pay && { label: msg('Total pay'), value: <span className="font-semibold text-primary-text">{money(result.pay.total)}</span> },
              ]}
            />
            <p className="text-xs text-muted-foreground">
              {t('Overtime here is the US federal rule: hours over {hours} in a workweek, at one and a half times the regular rate.', {
                hours: OVERTIME_AFTER_HOURS,
              })}
            </p>
          </>
        )}
      </ResultPanel>
    </div>
  );
}
