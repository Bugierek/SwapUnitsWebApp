import * as React from 'react';

import { T } from '@/i18n/components';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TABLE_CELL_CLASS } from '@/components/calculators/calculator-page';
import { HolidayDate } from '@/components/calculators/time-ui';
import { SATURDAY, isWeekendDay, toDayNumber, weekdayOf } from '@/lib/calculators/calendar';
import { HOLIDAY_NAMES, type Holiday } from '@/lib/calculators/holidays';

/** A holiday, and with `regions` (already in the page's language) where it's kept. */
export type HolidayRow = { holiday: Holiday; regions?: string };

/**
 * Holidays with their dates, the day off where one moved, and what a weekend holiday does; with
 * `hasHours` (Poland), that a Saturday holiday lowers the working time. A Regions column appears
 * when the rows name regions. The business days and public holidays country pages.
 */
export function HolidayTable({ rows, hasHours }: { rows: readonly HolidayRow[]; hasHours: boolean }) {
  const withRegions = rows.some((row) => row.regions !== undefined);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={TABLE_CELL_CLASS}>
            <T>Holiday</T>
          </TableHead>
          <TableHead className={TABLE_CELL_CLASS}>
            <T>Date</T>
          </TableHead>
          {withRegions && (
            <TableHead className={TABLE_CELL_CLASS}>
              <T>Regions</T>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ holiday, regions }) => (
          <TableRow key={`${holiday.key}-${toDayNumber(holiday.observed)}`}>
            {/* Names, some the same as in English (Corpus Christi): not machine-translated again. */}
            <TableCell translate="no" className={`${TABLE_CELL_CLASS} font-medium text-foreground`}>
              <T text={HOLIDAY_NAMES[holiday.key]} />
            </TableCell>
            <TableCell className={TABLE_CELL_CLASS}>
              <HolidayDate holiday={holiday} />
              {isWeekendDay(toDayNumber(holiday.observed)) && (
                <span className="block text-xs">
                  {hasHours && weekdayOf(holiday.observed) === SATURDAY ? (
                    <T>On a Saturday: not a working day, but it lowers the working time by 8 hours.</T>
                  ) : (
                    <T>On a weekend: no working day is lost.</T>
                  )}
                </span>
              )}
            </TableCell>
            {withRegions && (
              <TableCell translate="no" className={TABLE_CELL_CLASS}>
                {regions}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
