import * as React from 'react';
import type { Metadata } from 'next';
import Link from '@/i18n/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { getPresetsForCategory, unitData, usesBtcPrice } from '@/lib/unit-data';
import { getCategoryPath } from '@/lib/category-slugs';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { getServerRatesForCategory } from '@/lib/server-fx';
import { describeBtcRates, formatFxDateLabel } from '@/lib/conversion-formula';
import { getFuelEconomyDefaultValue } from '@/lib/ev-models';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import { describeEfficiency, getNotationWhyMessage, getSameUnits } from '@/lib/unit-notations';
import {
  UNITS_PATH,
  describeUnitDefinition,
  getDefinitionNoteMessage,
  getUnitDefaultTarget,
  getUnitDefinition,
  getUnitLeadTemplate,
  getUnitPagePath,
  listUnitPages,
  resolveUnitPage,
} from '@/lib/unit-pages';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { CategoryInSentence, UnitValueTable } from '@/components/unit-value-table';
import { msg } from '@/i18n/translate';
import { unitNameInSentence } from '@/lib/unit-label';
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from '@/i18n/config';
import { getI18n } from '@/i18n/server';
import { capitalize } from '@/i18n/unit-names';
import { pageMetadata } from '@/i18n/metadata';
import { CategoryName, N, T, UnitName } from '@/i18n/components';

// A unit page (/units/<category>/<unit>) in any language. English is served by
// src/app/[locale]/units/[categorySlug]/[unitSlug] (every unit prebuilt), the other languages by
// src/app/[locale]/t-units/... (launch set prebuilt, the rest on demand); both call this module.
// Currency pages show the ECB rates and revalidate hourly (fetchFxRates uses next.revalidate =
// 3600); BTC and sat's pages also show the BTC price (cached for a minute, btc-price.ts); the rest
// stay static until the next deploy.

export type UnitPageParams = { locale: string; categorySlug: string; unitSlug: string };

/** Every unit page, as route params without the locale. */
export const listUnitPageParams = () => listUnitPages().map(({ categorySlug, unitSlug }) => ({ categorySlug, unitSlug }));

// Shared by generateMetadata and the page within one render.
const loadPage = React.cache(async (categorySlug: string, unitSlug: string) => {
  const resolved = resolveUnitPage(categorySlug, unitSlug);
  if (!resolved) return null;
  const { category, unit } = resolved;
  // ECB rates for currencies; for BTC and sat also the BTC price (their table lists every currency).
  const fxRates = await getServerRatesForCategory(category);
  const definition = getUnitDefinition(category, unit, fxRates);
  return {
    ...resolved,
    fxRates,
    definition,
    lead: describeUnitDefinition(category, unit, definition),
    target: getUnitDefaultTarget(category, unit.symbol),
  };
});

export async function unitPageMetadata(locale: Locale, categorySlug: string, unitSlug: string): Promise<Metadata> {
  const page = await loadPage(categorySlug, unitSlug);
  if (!page) return {};
  const { category, unit, lead, target, definition, canonicalPath } = page;
  const i18n = await getI18n(locale);
  const { t } = i18n;
  const english = locale === DEFAULT_LOCALE;
  const categoryName = unitData[category].name;
  const unitLabel = english ? unit.name : i18n.unit(category, unit.symbol, unit.name);
  const categoryInSentence = english ? unitNameInSentence(categoryName) : i18n.categoryInSentence(category, categoryName);
  const leadTemplate = getUnitLeadTemplate(category, unit, definition);
  const leadText = english
    ? lead
    : capitalize(
        leadTemplate
          ? t(leadTemplate, { unit: i18n.unitInSentence(category, unit.symbol, unit.name), symbol: unit.symbol, category: categoryInSentence })
          : i18n.numbers(lead),
      );
  const vars = { lead: leadText, unit: unitLabel, category: categoryInSentence, symbol: unit.symbol, target: target.symbol };
  return pageMetadata(locale, canonicalPath, {
    title: t('{unit} ({symbol}): Definition and Conversions', { unit: unitLabel, symbol: unit.symbol }),
    description:
      category === 'Currency'
        ? t(msg('{lead}. {unit} in every other currency, and the usual conversion, {symbol} to {target}.'), vars)
        : t(msg('{lead}. {unit} in every other {category} unit, and the usual conversion, {symbol} to {target}.'), vars),
    type: 'article',
  });
}

export async function UnitPage({ locale, categorySlug, unitSlug }: { locale: Locale; categorySlug: string; unitSlug: string }) {
  const page = await loadPage(categorySlug, unitSlug);
  if (!page) notFound();

  // Translated pages render on demand (dynamicParams on), so a non-canonical slug lands here and
  // gets the canonical page, its canonical link naming the canonical URL. Not a redirect: see
  // PairPage (App Hosting doubles a cached redirect's Location header).
  //
  // English: only canonical slugs are rendered here. On a case-insensitive disk (macOS, not App Hosting's
  // Linux), a request for mass/KG finds kg's files and re-renders them under the other slug; fail
  // instead, so Next keeps the cached page (as the pair pages do).
  if (locale === DEFAULT_LOCALE && !page.isCanonical) {
    throw new Error(`Unit page rendered for non-canonical slug "${categorySlug}/${unitSlug}" (expected "${page.canonicalPath}")`);
  }

  const { category, unit, definition, lead, fxRates, target, canonicalPath } = page;
  // BTC and sat: where the currency values' rates are from (or that the price is missing).
  const btcRates = usesBtcPrice(category) ? describeBtcRates(fxRates) : null;
  const categoryName = unitData[category].name;
  const categoryPath = getCategoryPath(category);
  const notations = unit.alsoWrittenAs ?? [];
  const sameUnits = getSameUnits(category, unit.symbol);
  const efficiency = describeEfficiency(unit);
  const leadTemplate = getUnitLeadTemplate(category, unit, definition);
  const note = getDefinitionNoteMessage(definition, LOCALE_INFO[locale].intlLocale);
  // Popular pairs with the unit on either side, except the default conversion shown above them.
  const presets = getPresetsForCategory(category).filter(
    (preset) =>
      (preset.fromUnit === unit.symbol || preset.toUnit === unit.symbol) &&
      !(preset.fromUnit === unit.symbol && preset.toUnit === target.symbol),
  );
  const otherUnits = unitData[category].units
    .filter((other) => other.symbol !== unit.symbol)
    .map((other) => ({
      symbol: other.symbol,
      name: other.name,
      // Bitcoin's currencies have their pages under Currency.
      href: getUnitPagePath(other.unitType === 'currency' ? 'Currency' : category, other.symbol),
      pairHref: buildConversionPairUrl(category, unit.symbol, other.symbol),
    }));
  // Fuel economy starts from a realistic amount (a 30 MPG car, a 25 kWh/100mi EV) as its pair pages do.
  const initialValue = (category === 'Fuel Economy' ? getFuelEconomyDefaultValue(unit.symbol) : null) ?? 1;

  const i18n = await getI18n(locale);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: i18n.t('Home'), url: '/' },
      { name: i18n.t('All units'), url: UNITS_PATH },
      { name: i18n.unit(category, unit.symbol, unit.name), url: canonicalPath },
    ],
    locale,
  );

  const facts: Array<{ label: string; value: React.ReactNode } | false> = [
    { label: msg('Symbol'), value: <span className="font-mono">{unit.symbol}</span> },
    {
      label: msg('Category'),
      value: (
        <Link href={categoryPath} className="font-semibold text-primary-text transition hover:text-primary-text/80">
          <CategoryName category={category} name={categoryName} />
        </Link>
      ),
    },
    {
      label: msg('Definition'),
      value: (
        <>
          {definition.isReference ? (
            <T>Base unit</T>
          ) : (
            <span className="font-mono">
              {definition.text ? <N>{definition.text}</N> : <T>Rate unavailable right now</T>}
            </span>
          )}
          {note && (
            <span className="block text-xs text-muted-foreground">
              <T text={note.text} vars={note.vars} />
            </span>
          )}
        </>
      ),
    },
    efficiency !== null && { label: msg('Reads'), value: <T text={efficiency} /> },
    notations.length > 0 && {
      label: msg('Also written'),
      value: (
        <ul className="space-y-1">
          {notations.map((notation) => (
            <li key={notation.text} className="text-muted-foreground">
              <span className="font-mono font-semibold text-foreground">{notation.text}</span>{' '}
              <T text={getNotationWhyMessage(notation.why).text} vars={getNotationWhyMessage(notation.why).vars} />
            </li>
          ))}
        </ul>
      ),
    },
    sameUnits.length > 0 && {
      label: msg('Same unit as'),
      value: (
        <span className="text-muted-foreground">
          {sameUnits.map((other, index) => (
            <React.Fragment key={other.symbol}>
              {index > 0 && ', '}
              <Link href={getUnitPagePath(category, other.symbol)} className="font-mono font-semibold text-foreground transition hover:text-primary-text">
                {other.symbol}
              </Link>{' '}
              <T
                vars={{
                  name: <UnitName category={category} symbol={other.symbol} name={other.name} />,
                  from: unit.symbol,
                  to: other.symbol,
                }}
              >
                {'({name}): 1 {from} = 1 {to} exactly'}
              </T>
            </React.Fragment>
          ))}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CategoryTopbarBridge />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="transition hover:text-primary-text">
                <T>Home</T>
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={UNITS_PATH} className="transition hover:text-primary-text">
                <T>All units</T>
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="text-foreground">
                <UnitName category={category} symbol={unit.symbol} name={unit.name} />
              </span>
            </li>
          </ol>
        </nav>

        <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            <CategoryName category={category} name={categoryName} />
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            <UnitName category={category} symbol={unit.symbol} name={unit.name} />{' '}
            <span className="text-muted-foreground">({unit.symbol})</span>
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            {leadTemplate ? (
              <T
                text={leadTemplate}
                vars={{
                  unit: <UnitName category={category} symbol={unit.symbol} name={unit.name} form="sentence" />,
                  symbol: unit.symbol,
                  category: <CategoryInSentence category={category} name={categoryName} />,
                }}
              />
            ) : (
              <N>{lead}</N>
            )}
            .
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={buildConversionPairUrl(category, unit.symbol, target.symbol)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {unit.symbol}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              {target.symbol}
              <span className="sr-only">
                (
                <T
                  vars={{
                    from: <UnitName category={category} symbol={unit.symbol} name={unit.name} />,
                    to: <UnitName category={category} symbol={target.symbol} name={target.name} />,
                  }}
                >
                  {'{from} to {to}'}
                </T>
                )
              </span>
            </Link>
            <Link
              href={categoryPath}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
            >
              <T vars={{ category: <CategoryName category={category} name={categoryName} /> }}>{'{category} converter'}</T>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="unit-facts">
          <h2 id="unit-facts" className="text-xl font-semibold text-foreground">
            <T>Details</T>
          </h2>
          <dl className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card text-sm">
            {facts.map(
              (fact) =>
                fact && (
                  <div key={fact.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                    <dt className="font-medium text-muted-foreground">
                      <T text={fact.label} />
                    </dt>
                    <dd className="text-foreground">{fact.value}</dd>
                  </div>
                ),
            )}
          </dl>
        </section>

        <section className="space-y-4" aria-labelledby="unit-values">
          <div className="space-y-1">
            <h2 id="unit-values" className="text-xl font-semibold text-foreground">
              {category === 'Currency' ? (
                <T vars={{ symbol: unit.symbol }}>{'{symbol} in every other currency'}</T>
              ) : btcRates ? (
                <T vars={{ symbol: unit.symbol }}>{'{symbol} in other bitcoin units and every currency'}</T>
              ) : (
                <T vars={{ symbol: unit.symbol, category: <CategoryInSentence category={category} name={categoryName} /> }}>
                  {'{symbol} in every other {category} unit'}
                </T>
              )}
            </h2>
            <p className="text-sm text-muted-foreground">
              <T>Change the amount to recalculate. A value opens its conversion page with the amount filled in.</T>
              {category === 'Fuel Economy' && (
                <>
                  {' '}
                  <T>Between fuel and electric units the values use the EPA equivalence of 33.705 kWh per US gallon of gasoline.</T>
                </>
              )}
              {category === 'Currency' && note && (
                <>
                  {' '}
                  <T text={note.text} vars={note.vars} />.
                </>
              )}
              {btcRates && (
                <>
                  {' '}
                  <T text={btcRates.text} vars={{ ...btcRates.vars, date: formatFxDateLabel(fxRates?.date ?? '', LOCALE_INFO[locale].intlLocale) }} />.
                </>
              )}
            </p>
          </div>
          {category === 'Currency' && !fxRates ? (
            <p className="rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground">
              <T
                vars={{
                  link: (
                    <Link href={categoryPath} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                      <T>currency converter</T>
                    </Link>
                  ),
                }}
              >
                {"Today's ECB rates could not be loaded. The {link} fetches them live."}
              </T>
            </p>
          ) : (
            <UnitValueTable
              category={category}
              symbol={unit.symbol}
              units={otherUnits}
              initialValue={initialValue}
              fxContext={fxRates}
            />
          )}
        </section>

        {presets.length > 0 && (
          <section className="space-y-3" aria-labelledby="unit-presets">
            <h2 id="unit-presets" className="text-xl font-semibold text-foreground">
              <T vars={{ symbol: unit.symbol }}>{'Popular conversions with {symbol}'}</T>
            </h2>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => (
                <Link
                  key={`${preset.fromUnit}-${preset.toUnit}`}
                  href={buildConversionPairUrl(category, preset.fromUnit, preset.toUnit)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-card px-3.5 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:text-primary-text"
                >
                  {preset.fromUnit}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  {preset.toUnit}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <Footer />
    </div>
  );
}
