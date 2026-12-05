import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  listAllConversionPairs,
  resolveConversionPairPage,
  type ResolvedConversionPairPage,
} from '@/lib/conversion-pairs';
import { getUnitsForCategory, getPresetsForCategory, isCurrencyCode, pairUsesLiveRates } from '@/lib/unit-data';
import { getCategoryInfo } from '@/lib/category-info';
import { convertNumericValue } from '@/lib/conversion-math';
import { type CurrencyCode, type FxRatesResponse } from '@/lib/fx';
import { getServerRatesForCategory } from '@/lib/server-fx';
import { getConversionRelation, type FxContext } from '@/lib/conversion-formula';
import {
  buildCurrencyRateMessages,
  buildFormulaInsightMessages,
  buildPairDescriptionMessage,
  buildPairTitle,
  buildPairTitleAnswer,
  buildQuickTableHintMessages,
  type PairCopyInput,
  type PairMessage,
} from '@/lib/pair-metadata';
import { formatFxDateLabel } from '@/lib/conversion-formula';
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from '@/i18n/config';
import { getCategoryCopy, getI18n, type ServerI18n } from '@/i18n/server';
import { pageMetadata } from '@/i18n/metadata';
import { CategoryCopyProvider } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import type { UnitCategory } from '@/types';
import { ConversionPairPageContent } from '@/components/conversion-pair-page-content';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import { getFuelEconomyDefaultValue } from '@/lib/ev-models';

// A conversion pair page (/conversions/<category>/<pair>) in any language. English is served by
// src/app/[locale]/conversions/[categorySlug]/[pairSlug] (every pair prebuilt), the other
// languages by src/app/[locale]/t-conversions/... (launch pairs prebuilt, the rest on demand);
// both call this module.

export type PairPageParams = {
  locale: string;
  categorySlug: string;
  pairSlug: string;
};

const sampleMultipliers: number[] = [0.25, 0.5, 1, 2, 5, 10, 25, 100];
const temperatureSampleSet: number[] = [-40, -10, 0, 32, 68, 100];
const currencySampleSet: number[] = [1, 5, 10, 20, 50, 100, 500, 1000];
// Amounts people hold or pay: fractions of a bitcoin, satoshis from a tip to a whole coin.
const bitcoinSampleSets: Record<string, number[]> = {
  BTC: [0.0001, 0.001, 0.01, 0.1, 0.5, 1, 5, 10],
  sat: [100, 1000, 10_000, 50_000, 100_000, 1_000_000, 10_000_000, 100_000_000],
};

// Realistic values per Fuel Economy unit (EVs from about 20 to 50 kWh/100mi, gasoline cars from
// about 15 to 50 MPG), so quick-table rows describe real vehicles rather than 2, 4, 6...
const fuelEconomySampleSets: Record<string, number[]> = {
  'km/L': [8, 10, 12, 15, 18, 20, 25],
  'L/100km': [4, 5, 6, 7, 8, 10, 12],
  'L/100mi': [8, 10, 12, 14, 16, 18, 20],
  'MPG (US)': [15, 20, 25, 30, 35, 40, 50],
  'MPG (UK)': [20, 25, 30, 35, 40, 50, 60],
  MPGe: [60, 70, 80, 90, 100, 110, 120, 130, 140],
  'km/kWh': [3, 4, 5, 6, 7, 8],
  'mi/kWh': [2, 2.5, 3, 3.5, 4, 4.5, 5],
  'kWh/100km': [12, 15, 18, 21, 24, 27, 30],
  'kWh/100mi': [20, 25, 30, 35, 40, 45, 50],
  'Wh/km': [120, 150, 180, 210, 240, 270, 300],
  'Wh/mi': [200, 250, 300, 350, 400, 450, 500],
};
const fuelEconomyFallbackSampleSet: number[] = [2, 4, 6, 8, 10, 15, 20];

// Sample inputs for a quick table whose input column is in `unitSymbol`.
const buildSampleValues = (category: UnitCategory, unitSymbol: string): number[] => {
  if (category === 'Temperature') {
    return temperatureSampleSet;
  }
  if (category === 'Fuel Economy') {
    return fuelEconomySampleSets[unitSymbol] ?? fuelEconomyFallbackSampleSet;
  }
  if (category === 'Currency' || (category === 'Bitcoin' && isCurrencyCode(unitSymbol))) {
    return currencySampleSet;
  }
  if (category === 'Bitcoin') {
    return bitcoinSampleSets[unitSymbol] ?? sampleMultipliers;
  }
  return sampleMultipliers;
};

const buildPairCopyInput = async (resolved: ResolvedConversionPairPage): Promise<{
  copy: PairCopyInput;
  fxRates: FxRatesResponse | null;
}> => {
  const { category, fromUnit, toUnit } = resolved;
  // Currency pages and Bitcoin's pairs with a currency (ECB rates and the BTC price); BTC to sat needs none.
  const fxRates = pairUsesLiveRates(category, fromUnit.symbol, toUnit.symbol) ? await getServerRatesForCategory(category) : null;
  const fxContext: FxContext | null = fxRates
    ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates }
    : null;
  return {
    fxRates,
    copy: {
      category,
      from: { symbol: fromUnit.symbol, name: fromUnit.name },
      to: { symbol: toUnit.symbol, name: toUnit.name },
      relation: getConversionRelation(category, fromUnit.symbol, toUnit.symbol, fxContext),
      reverseRelation: getConversionRelation(category, toUnit.symbol, fromUnit.symbol, fxContext),
      fxContext,
      fxDate: fxRates?.date ?? null,
      fxBtc: fxRates?.btc ?? null,
    },
  };
};

/** Every canonical pair page, as route params without the locale. */
export const listPairPageParams = () =>
  listAllConversionPairs().map(({ categorySlug, pairSlug }) => ({ categorySlug, pairSlug }));

/**
 * A pair message (pair-metadata's PairMessage) in the page's language: names, dates and numbers
 * localized as ConversionPairPageContent's renderMessages does in the browser.
 */
const renderServerMessage = (i18n: ServerI18n, segment: PairMessage, resolved: ResolvedConversionPairPage): string => {
  if (i18n.locale === DEFAULT_LOCALE) return i18n.t(segment.message, segment.vars);
  const { category, fromUnit, toUnit } = resolved;
  const vars: Record<string, string | number> = { ...segment.vars };
  for (const [key, value] of Object.entries(vars)) {
    if (typeof value === 'string' && /^(formula|rates|rate|reverseRate|example1|example2)$/.test(key)) vars[key] = i18n.numbers(value);
  }
  if ('names' in vars) vars.names = i18n.pair(category, fromUnit, toUnit, String(vars.names));
  if ('fromName' in vars) vars.fromName = i18n.unit(category, fromUnit.symbol, fromUnit.name);
  if ('toName' in vars) vars.toName = i18n.unit(category, toUnit.symbol, toUnit.name);
  if (segment.dateKey) vars.date = formatFxDateLabel(segment.dateKey, LOCALE_INFO[i18n.locale].intlLocale);
  return i18n.t(segment.message, vars);
};

/** The page's title (before " | SwapUnits"): buildPairTitle's English, or its translation. */
const localizedPairTitle = (i18n: ServerI18n, copy: PairCopyInput, resolved: ResolvedConversionPairPage): string => {
  const englishTitle = buildPairTitle(copy);
  if (i18n.locale === DEFAULT_LOCALE) return englishTitle;
  const { category, fromUnit, toUnit } = resolved;
  const { t } = i18n;
  const names = i18n.pair(category, fromUnit, toUnit, `${fromUnit.name} to ${toUnit.name}`);
  const withSymbols = englishTitle.includes(`(${fromUnit.symbol} to ${toUnit.symbol})`)
    ? t('{names} ({fromSymbol} to {toSymbol})', { names, fromSymbol: fromUnit.symbol, toSymbol: toUnit.symbol })
    : names;
  const answer = buildPairTitleAnswer(copy);
  const translatedAnswer =
    answer === 'Exchange Rate' ? t(msg('Exchange Rate')) : answer === 'Live Price' ? t(msg('Live Price')) : answer ? i18n.numbers(answer) : null;
  return translatedAnswer ? `${withSymbols} – ${translatedAnswer}` : withSymbols;
};

export async function pairPageMetadata(locale: Locale, categorySlug: string, pairSlug: string): Promise<Metadata> {
  const resolved = resolveConversionPairPage(categorySlug, pairSlug);
  if (!resolved) {
    return {};
  }

  const { copy } = await buildPairCopyInput(resolved);
  const i18n = await getI18n(locale);
  return pageMetadata(locale, resolved.canonicalPath, {
    title: localizedPairTitle(i18n, copy, resolved),
    description: renderServerMessage(i18n, buildPairDescriptionMessage(copy), resolved),
    type: 'article',
  });
}

export async function PairPage({ locale, categorySlug, pairSlug }: { locale: Locale; categorySlug: string; pairSlug: string }) {
  const resolved = resolveConversionPairPage(categorySlug, pairSlug);
  if (!resolved) {
    notFound();
  }

  // Translated pages render on demand (dynamicParams on), so a non-canonical slug (KG-TO-LB, or a
  // pair another category owns) lands here. It gets the canonical page, whose canonical link and
  // hreflang name the canonical URL. Not a redirect: this render is cached, and App Hosting serves
  // a cached redirect with its Location header doubled ("/a,/a"), which browsers follow to a 404.
  // English variants are redirected per request by ../[...slug]/page.tsx.
  //
  // English: only canonical slugs are rendered here (dynamicParams = false); variants such as degc-to-degf
  // are redirected, with their query string, by ../[...slug]/page.tsx. One exception: on a
  // case-insensitive filesystem (macOS, not the Linux servers App Hosting runs), a request for
  // degc-to-degf finds degC-to-degF's cached files, is served that page, and re-renders it in the
  // background under the lowercase slug. Whatever that render returned would be written over the
  // canonical page's cache files (a redirect would also lose its Location header in the cache),
  // so it fails instead: Next keeps the existing cache entry when a revalidation throws.
  if (locale === DEFAULT_LOCALE && !resolved.isCanonical) {
    throw new Error(`Pair page rendered for non-canonical slug "${pairSlug}" (expected "${resolved.canonicalSlug}")`);
  }

  const { category, fromUnit: fromUnitDetails, toUnit: toUnitDetails, canonicalPath } = resolved;
  const categoryInfo = getCategoryInfo(category);
  const { copy, fxRates } = await buildPairCopyInput(resolved);

  // Use the canonical symbols from our data so calculations resolve (e.g., µ-prefixed units).
  const resolvedFromSymbol = fromUnitDetails.symbol;
  const resolvedToSymbol = toUnitDetails.symbol;
  const fxContext = copy.fxContext ?? undefined;

  const buildRows = (from: string, to: string) =>
    buildSampleValues(category, from)
      .map((sample) => {
        const converted = convertNumericValue(category, from, to, sample, fxContext);
        if (converted === null) return null;
        return {
          input: sample,
          output: converted,
        };
      })
      .filter((row): row is { input: number; output: number } => row !== null)
      .slice(0, 10);

  const exampleRows = buildRows(resolvedFromSymbol, resolvedToSymbol);
  const reverseExampleRows = buildRows(resolvedToSymbol, resolvedFromSymbol);

  const otherUnits = getUnitsForCategory(category).filter(
    (unit) => unit.symbol !== resolvedFromSymbol && unit.symbol !== resolvedToSymbol,
  );

  const navbarPresets = getPresetsForCategory(category).slice(0, 12);

  const i18n = await getI18n(locale);
  const categoryCopy = await getCategoryCopy(locale, categoryInfo.slug);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: i18n.t('Home'), url: '/' },
      { name: categoryCopy?.title ?? categoryInfo.title, url: `/measurements/${categoryInfo.slug}` },
      { name: i18n.t('{from} to {to}', { from: resolvedFromSymbol, to: resolvedToSymbol }), url: canonicalPath },
    ],
    locale,
  );

  // Latest rates seed the live converter, so the HTML shows the converted value. Historical links
  // (?fxMode=historical&fxDate=...) switch to their date in the browser.
  const initialFxRates = fxRates;
  // When this HTML was rendered. ISR serves a stale page once before regenerating it in the
  // background (and a cold-started server starts from the build-time HTML), so PairConverter
  // refetches rates when the page is older than the 1-hour revalidate window.
  const initialFxRatesRenderedAt = initialFxRates ? Date.now() : null;

  // Fuel Economy pages open on a realistic value (a 25 kWh/100mi EV or a 30 MPG car, converted
  // into the "from" unit) instead of 1 kWh/100mi = 100 mi/kWh. Other categories start at 1.
  const initialValue =
    category === 'Fuel Economy' ? getFuelEconomyDefaultValue(resolvedFromSymbol) ?? undefined : undefined;

  return (
    <CategoryCopyProvider copies={{ [categoryInfo.slug]: categoryCopy }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <ConversionPairPageContent
        categoryInfo={{ category, slug: categoryInfo.slug, title: categoryInfo.title }}
        fromSymbol={resolvedFromSymbol}
        toSymbol={resolvedToSymbol}
        fromUnit={{ symbol: resolvedFromSymbol, name: fromUnitDetails.name }}
        toUnit={{ symbol: resolvedToSymbol, name: toUnitDetails.name }}
        formulaInsight={buildFormulaInsightMessages(copy)}
        quickTableHint={buildQuickTableHintMessages(copy)}
        rateSummary={fxRates ? buildCurrencyRateMessages(copy) : null}
        exampleRows={exampleRows}
        reverseExampleRows={reverseExampleRows}
        otherUnits={otherUnits.map((unit) => ({ symbol: unit.symbol, name: unit.name }))}
        navbarPresets={navbarPresets}
        initialFxRates={initialFxRates}
        initialFxRatesRenderedAt={initialFxRatesRenderedAt}
        initialValue={initialValue}
      />
    </CategoryCopyProvider>
  );
}
