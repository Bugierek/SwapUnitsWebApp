'use client';

import * as React from 'react';
import { Minus, Plus, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useNumbers, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';
import { formatPlain, parseCalculatorNumber } from '@/lib/calculators/format';
import {
  SECONDS_PER_DAY,
  addToClock,
  durationSeconds,
  parseClockTime,
  splitDuration,
  sumDurations,
  timeBetween,
  type DurationInput,
  type DurationResult,
} from '@/lib/calculators/time';
import { CALCULATOR_CARD_CLASS, ClearButton, NumberField, ResultHeadline, ResultPanel, ResultRows, Toggle, numberFieldState } from './calculator-ui';
import { DIRECTIONS, TimeField, joinCounts, useCountWords, useDateWords } from './time-ui';

type Mode = 'sum' | 'between' | 'clock';
const MODES = [
  { key: 'sum', label: msg('Add or subtract times') },
  { key: 'between', label: msg('Time between two times') },
  { key: 'clock', label: msg('Add time to a clock time') },
] as const;

type Row = { sign: 1 | -1; hours: string; minutes: string; seconds: string };
const MAX_ROWS = 10;
const EMPTY_ROW: Row = { sign: 1, hours: '', minutes: '', seconds: '' };

/** Hours, minutes and seconds fields for one duration. */
function DurationFields({ id, row, onChange }: { id: string; row: Row; onChange: (row: Row) => void }) {
  const part = (key: 'hours' | 'minutes' | 'seconds', label: string, unit: string) => (
    <NumberField
      id={`${id}-${key}`}
      label={label}
      unit={unit}
      field={numberFieldState(row[key], parseCalculatorNumber(row[key]), (text) => onChange({ ...row, [key]: text }))}
    />
  );
  return (
    <div className="grid grid-cols-3 gap-3">
      {part('hours', msg('Hours'), 'h')}
      {part('minutes', msg('Minutes'), 'min')}
      {part('seconds', msg('Seconds'), 's')}
    </div>
  );
}

const toInput = (row: Row): DurationInput => ({
  sign: row.sign,
  hours: parseCalculatorNumber(row.hours),
  minutes: parseCalculatorNumber(row.minutes),
  seconds: parseCalculatorNumber(row.seconds),
});

/** h:mm:ss, the same in decimal hours, minutes and seconds, and in days, hours, minutes and seconds. */
function DurationRows({ result }: { result: DurationResult }) {
  const t = useT();
  const numbers = useNumbers();
  const words = useCountWords();
  const parts = splitDuration(result.totalSeconds);
  const spelled = joinCounts(words, [
    ['days', parts.days],
    ['hours', parts.hours],
    ['minutes', parts.minutes],
    ['seconds', parts.seconds],
  ]);
  return (
    <>
      <ResultHeadline label={msg('Total')} value={result.clock} />
      <ResultRows
        rows={[
          { label: msg('Spelled out'), value: `${parts.negative ? '−' : ''}${spelled}` },
          { label: msg('In hours'), value: numbers.text(`${formatPlain(result.hours, 8)} h`) },
          { label: msg('In minutes'), value: numbers.text(`${formatPlain(result.minutes, 10)} min`) },
          { label: msg('In seconds'), value: numbers.text(`${formatPlain(result.totalSeconds, 12)} s`) },
        ]}
      />
      {Math.abs(result.totalSeconds) >= SECONDS_PER_DAY && (
        <p className="text-xs text-muted-foreground">{t('Hours keep counting past 24: 26:30:00 is 1 day, 2 hours and 30 minutes.')}</p>
      )}
    </>
  );
}

export function TimeCalculator() {
  const t = useT();
  const dates = useDateWords();
  const [mode, setMode] = React.useState<Mode>('sum');

  // Add or subtract
  const [rows, setRows] = React.useState<Row[]>([
    { sign: 1, hours: '1', minutes: '45', seconds: '' },
    { sign: 1, hours: '2', minutes: '30', seconds: '' },
  ]);
  const setRow = (index: number, row: Row) => setRows((current) => current.map((old, i) => (i === index ? row : old)));
  const sum = sumDurations(rows.map(toInput));

  // Between two times
  const [start, setStart] = React.useState('09:00');
  const [end, setEnd] = React.useState('17:30');
  const between = timeBetween(parseClockTime(start), parseClockTime(end));

  // Clock time plus a duration
  const [clockStart, setClockStart] = React.useState('22:30');
  // The offset's sign is the Add / Subtract choice.
  const [offset, setOffset] = React.useState<Row>({ sign: 1, hours: '3', minutes: '45', seconds: '' });
  const clock = addToClock(parseClockTime(clockStart), durationSeconds(toInput(offset)));

  const dayShiftText = (shift: number) =>
    shift === 0
      ? t('the same day')
      : shift > 0
        ? t.plural(shift, '{count} day later', '{count} days later')
        : t.plural(-shift, '{count} day earlier', '{count} days earlier');

  return (
    <div className={CALCULATOR_CARD_CLASS}>
      <Toggle label={msg('Calculate')} options={MODES} value={mode} onChange={setMode} />

      {mode === 'sum' && (
        <>
          <ol className="space-y-4">
            {rows.map((row, index) => (
              <li key={index} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  {index === 0 ? (
                    <span className="text-sm font-semibold text-foreground">{t('Time {number}', { number: 1 })}</span>
                  ) : (
                    <Toggle
                      label={t('Time {number}', { number: index + 1 })}
                      hideLabel
                      options={[
                        { key: 1, label: <Plus className="h-4 w-4" aria-label={t('Add')} /> },
                        { key: -1, label: <Minus className="h-4 w-4" aria-label={t('Subtract')} /> },
                      ]}
                      value={row.sign}
                      onChange={(sign) => setRow(index, { ...row, sign })}
                    />
                  )}
                  {rows.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                      aria-label={t('Remove time {number}', { number: index + 1 })}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
                <DurationFields id={`time-row-${index}`} row={row} onChange={(next) => setRow(index, next)} />
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={rows.length >= MAX_ROWS}
              onClick={() => setRows((current) => [...current, EMPTY_ROW])}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {t('Add a time')}
            </Button>
            <ClearButton onClick={() => setRows([EMPTY_ROW, EMPTY_ROW])} />
          </div>
          <ResultPanel empty={sum.ok ? undefined : sum.message}>{sum.ok && <DurationRows result={sum} />}</ResultPanel>
        </>
      )}

      {mode === 'between' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TimeField id="time-start" label={msg('Start time')} value={start} onChange={setStart} />
            <TimeField id="time-end" label={msg('End time')} value={end} onChange={setEnd} />
          </div>
          <ResultPanel empty={between.ok ? undefined : between.message}>
            {between.ok && (
              <>
                <DurationRows result={between} />
                {between.nextDay && <p className="text-xs text-muted-foreground">{t('The end time is earlier than the start, so it is counted on the next day.')}</p>}
              </>
            )}
          </ResultPanel>
        </>
      )}

      {mode === 'clock' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TimeField id="clock-start" label={msg('Start time')} value={clockStart} onChange={setClockStart} />
            <Toggle label={msg('Then')} options={DIRECTIONS} value={offset.sign} onChange={(sign) => setOffset({ ...offset, sign })} />
          </div>
          <DurationFields id="clock-offset" row={offset} onChange={setOffset} />
          <ResultPanel empty={clock.ok ? undefined : clock.message}>
            {clock.ok && (
              <>
                <ResultHeadline label={msg('Time')} value={dates.clock(clock.time)} />
                <p className="text-sm text-muted-foreground">{dayShiftText(clock.dayShift)}</p>
              </>
            )}
          </ResultPanel>
        </>
      )}
    </div>
  );
}
