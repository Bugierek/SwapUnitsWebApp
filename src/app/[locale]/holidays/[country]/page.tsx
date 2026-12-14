import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import Link from '@/i18n/link';
import { T } from '@/i18n/components';
import { LOCALE_INFO } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';
import { getI18n, localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import {
  CalculatorSection,
  CalculatorShell,
  FaqSection,
  HOME_CRUMB,
  LINK_CLASS,
  PageSection,
  SourcesSection,
  Strong,
  type FaqItem,
} from '@/components/calculators/calculator-page';
import { Count, LongDate } from '@/components/calculators/time-ui';
import { CountryLinks } from '@/components/calculators/country-links';
import { HolidayTable } from '@/components/calculators/holiday-table';
import { toDayNumber } from '@/lib/calculators/calendar';
import { HOLIDAY_PAGES, findCountryPage, holidaysPath, workingDaysPath } from '@/lib/calculators/country-pages';
import { holidayCounts, holidaysByRegion, longWeekends } from '@/lib/calculators/holiday-pages';
import { HOLIDAY_NAMES, countryRegions, type RegionCode } from '@/lib/calculators/holidays';
import { HOLIDAYS_PATH } from '@/lib/calculators/registry';
import { countrySources } from '@/lib/calculators/sources';
import { COUNTRY_RULES, IN_COUNTRY, NO_WEEKEND_RULE, WORKING_DAYS_YEAR, hasWorkingTime } from '@/lib/calculators/working-days';

// One page per country (/holidays/germany): the year's public holidays with their weekdays, the
// days only some regions keep, the long weekends and bridge days, the country's rules and only its
// sources. Built in every language; indexed in English and the country's language.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return HOLIDAY_PAGES.map(({ slug }) => ({ locale: params.locale, country: slug }));
}

type PageProps = { params: Promise<{ locale: string; country: string }> };

const YEAR = WORKING_DAYS_YEAR;

async function describe(params: PageProps['params']) {
  const { country: slug } = await params;
  const locale = await localeParam(params);
  const page = findCountryPage(HOLIDAY_PAGES, slug);
  if (!page) return null;
  const { t } = await getI18n(locale);
  return { locale, page, t, inCountry: t(IN_COUNTRY[page.country]) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const facts = await describe(params);
  if (!facts) return {};
  const { locale, page, t, inCountry } = facts;
  const vars = { year: String(YEAR), inCountry };
  return pageMetadata(locale, page.path, {
    title: t('Public holidays {year} {inCountry}: dates, weekdays and long weekends', vars),
    description: t(
      '{year} {inCountry}: every public holiday with its date and weekday, the days moved off weekends, the long weekends and bridge days, and the law behind each date.',
      vars,
    ),
  });
}

export default async function HolidaysPage({ params }: PageProps) {
  const facts = await describe(params);
  if (!facts) notFound();
  const { locale, page, t, inCountry } = facts;
  const { country } = page;
  const yearText = String(YEAR);
  const regions = countryRegions(country);
  // The long weekends use the region the working days page counts (England and Wales, Victoria,
  // the holidays every German state shares).
  const region = regions?.[0];
  const { national, regional } = holidaysByRegion(YEAR, country);
  const { weekends, bridges } = longWeekends(YEAR, country, region?.key);
  const counts = holidayCounts(national, YEAR);
  const hasHours = hasWorkingTime(country);
  const list = new Intl.ListFormat(LOCALE_INFO[locale].intlLocale, { type: 'conjunction' });
  const places = regions?.filter((entry) => !entry.common) ?? [];
  const placeName = new Map(places.map((entry) => [entry.key, t(entry.label)]));
  const regionNames = (keys: readonly RegionCode[]) => list.format(keys.map((key) => placeName.get(key)!));
  const workingDaysTitle = hasHours ? msg('Working days and hours {year} {inCountry}') : msg('Working days {year} {inCountry}');

  const faq: FaqItem[] = [
    {
      question: <T vars={{ year: yearText, inCountry }}>{'How many public holidays are there {inCountry} in {year}?'}</T>,
      answer: (
        <p>
          <T vars={{ count: <Count unit="publicHolidays" count={counts.holidays} />, weekdays: String(counts.onWeekdays) }}>
            {'{count}, {weekdays} of them from Monday to Friday.'}
          </T>{' '}
          {regional.length > 0 && <T vars={{ count: String(regional.length) }}>{'Days only some regions keep: {count} more.'}</T>}
        </p>
      ),
    },
    { question: <T>Which holidays are counted?</T>, answer: <p><T text={COUNTRY_RULES[country].holidays} /></p> },
    { question: <T>What happens when a holiday falls on a weekend?</T>, answer: <p><T text={COUNTRY_RULES[country].weekend ?? NO_WEEKEND_RULE} /></p> },
    {
      question: <T vars={{ year: yearText, inCountry }}>{'How many long weekends are there {inCountry} in {year}?'}</T>,
      answer: (
        <p>
          <T vars={{ count: <Count unit="longWeekends" count={weekends.length} />, bridges: String(bridges.length) }}>
            {'{count}, each three or more days off in a row. Bridge days, where one day of leave gives four or more days off: {bridges}.'}
          </T>
        </p>
      ),
    },
  ];

  return (
    <CalculatorShell
      badge={msg('Public holidays')}
      title={msg('Public holidays {year} {inCountry}')}
      titleVars={{ year: yearText, inCountry }}
      trail={[
        HOME_CRUMB,
        { name: msg('Public holidays'), url: HOLIDAYS_PATH },
        { name: msg('Public holidays {year} {inCountry}'), vars: { year: yearText, inCountry }, url: page.path },
      ]}
      intro={
        <>
          <p>
            <T
              vars={{
                year: yearText,
                inCountry,
                count: <Strong><Count unit="publicHolidays" count={counts.holidays} /></Strong>,
                weekdays: String(counts.onWeekdays),
              }}
            >
              {'{year} {inCountry}: {count}, {weekdays} of them from Monday to Friday.'}
            </T>{' '}
            {regional.length > 0 && <T vars={{ count: String(regional.length) }}>{'Days only some regions keep: {count} more.'}</T>}
          </p>
          {places.length > 0 && (
            <p className="text-sm">
              <T vars={{ regions: list.format([...placeName.values()]) }}>{'Regions: {regions}.'}</T>
            </p>
          )}
        </>
      }
    >
      <PageSection id="holidays-list" title={places.length > 0 ? msg('Holidays in every region') : msg('Public holidays {year}')} titleVars={{ year: yearText }}>
        <HolidayTable rows={national.map((holiday) => ({ holiday }))} hasHours={hasHours} />
      </PageSection>

      {regional.length > 0 && (
        <PageSection id="holidays-regional" title={msg('Holidays only some regions keep')}>
          <HolidayTable rows={regional.map(({ holiday, regions: keys }) => ({ holiday, regions: regionNames(keys) }))} hasHours={hasHours} />
        </PageSection>
      )}

      <CalculatorSection id="holidays-long-weekends" title={msg('Long weekends {year}')} titleVars={{ year: yearText }}>
        {region && (
          <p>
            {region.common ? (
              <T>With the holidays every state shares.</T>
            ) : (
              <T vars={{ region: <T text={region.label} /> }}>{'With the holidays of {region}.'}</T>
            )}
          </p>
        )}
        <ul className="space-y-1.5">
          {weekends.map((run) => (
            <li key={toDayNumber(run.start)}>
              <T
                vars={{
                  start: <LongDate date={run.start} short />,
                  end: <LongDate date={run.end} short />,
                  days: <Strong><Count unit="days" count={run.days} /></Strong>,
                  // Names, some the same as in English (Corpus Christi), as in the tables.
                  holidays: <span translate="no">{list.format(run.holidays.map((holiday) => t(HOLIDAY_NAMES[holiday.key])))}</span>,
                }}
              >
                {'{start} to {end}, {days} in a row: {holidays}'}
              </T>
            </li>
          ))}
        </ul>
        {bridges.length > 0 ? (
          <>
            <p className="font-medium text-foreground">
              <T>Bridge days</T>
            </p>
            <ul className="space-y-1.5">
              {bridges.map((bridge) => (
                <li key={toDayNumber(bridge.day)}>
                  <T vars={{ day: <LongDate date={bridge.day} short />, days: <Strong><Count unit="days" count={bridge.days} /></Strong> }}>
                    {'Take {day} off: {days} in a row.'}
                  </T>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            <T>No single working day sits between two holidays or weekends this year.</T>
          </p>
        )}
      </CalculatorSection>

      <CalculatorSection id="holidays-working-days" title={msg('Working days')}>
        <p>
          <T
            vars={{
              link: (
                <Link href={workingDaysPath(country)} className={LINK_CLASS}>
                  <T text={workingDaysTitle} vars={{ year: yearText, inCountry }} />
                </Link>
              ),
            }}
          >
            {'{link}: by month and quarter, with a calculator for any dates.'}
          </T>
        </p>
      </CalculatorSection>

      <FaqSection faq={faq} />

      <SourcesSection sources={countrySources(country)} />

      <PageSection id="holidays-countries" title={msg('Other countries')}>
        <CountryLinks href={holidaysPath} except={country} />
      </PageSection>
    </CalculatorShell>
  );
}
