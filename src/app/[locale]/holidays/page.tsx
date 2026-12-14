import * as React from 'react';
import type { Metadata } from 'next';

import Link from '@/i18n/link';
import { T } from '@/i18n/components';
import { pageMetadata } from '@/i18n/metadata';
import { getI18n, localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalculatorShell, HOME_CRUMB, LINK_CLASS, PageSection, TABLE_CELL_CLASS } from '@/components/calculators/calculator-page';
import { CountryFlag } from '@/components/country-flag';
import { HOLIDAY_PAGES } from '@/lib/calculators/country-pages';
import { holidayCounts, holidaysByRegion, longWeekends } from '@/lib/calculators/holiday-pages';
import { COUNTRIES } from '@/lib/calculators/holidays';
import { HOLIDAYS_PATH } from '@/lib/calculators/registry';
import { WORKING_DAYS_YEAR } from '@/lib/calculators/working-days';

// The public holidays hub (/holidays): every country's holidays, weekday holidays and long
// weekends side by side, each linking to its page.
export const dynamic = 'force-static';

type PageProps = { params: Promise<{ locale: string }> };

const YEAR = WORKING_DAYS_YEAR;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  const { t } = await getI18n(locale);
  const vars = { year: String(YEAR), count: String(HOLIDAY_PAGES.length) };
  return pageMetadata(locale, HOLIDAYS_PATH, {
    title: t('Public holidays {year} by country: dates and long weekends', vars),
    description: t(
      'The public holidays of {year} in {count} countries, with the weekday of each, the long weekends and bridge days, and the regional holidays of the UK, Germany and Australia, from the laws that set them.',
      vars,
    ),
  });
}

// Each country's figures, counted as on its page: holidays every region keeps, those on a weekday,
// and long weekends with its first region's holidays.
const ROWS = HOLIDAY_PAGES.map((page) => {
  const { national } = holidaysByRegion(YEAR, page.country);
  return {
    ...page,
    ...holidayCounts(national, YEAR),
    longWeekends: longWeekends(YEAR, page.country).weekends.length,
  };
});

export default async function HolidaysHubPage({ params }: PageProps) {
  await localeParam(params);
  const yearText = String(YEAR);
  return (
    <CalculatorShell
      badge={msg('Public holidays')}
      title={msg('Public holidays {year} by country')}
      titleVars={{ year: yearText }}
      trail={[HOME_CRUMB, { name: msg('Public holidays'), url: HOLIDAYS_PATH }]}
      intro={
        <p>
          <T vars={{ year: yearText }}>
            {'Every public holiday of {year} in each country, with its weekday, the days moved off weekends, the long weekends and bridge days, and the law behind each date.'}
          </T>
        </p>
      }
    >
      <PageSection id="holidays-countries" title={msg('Countries')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Country</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Public holidays</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>On weekdays</T>
              </TableHead>
              <TableHead className={TABLE_CELL_CLASS}>
                <T>Long weekends</T>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row.country}>
                <TableCell className={TABLE_CELL_CLASS}>
                  <Link href={row.path} prefetch={false} className={`inline-flex items-center gap-2 ${LINK_CLASS}`}>
                    <CountryFlag country={row.country} />
                    <T text={COUNTRIES[row.country].label} />
                  </Link>
                </TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{row.holidays}</TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{row.onWeekdays}</TableCell>
                <TableCell className={`${TABLE_CELL_CLASS} tabular-nums`}>{row.longWeekends}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-sm text-muted-foreground">
          <T>
            For the UK and Germany, the holidays every nation or state keeps; for Australia, those Victoria and Tasmania share. Long
            weekends count England and Wales, Victoria and the holidays every German state shares. Each country&apos;s page lists the
            regional holidays.
          </T>
        </p>
      </PageSection>
    </CalculatorShell>
  );
}
