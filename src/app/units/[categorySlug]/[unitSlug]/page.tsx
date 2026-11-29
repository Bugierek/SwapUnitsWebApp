import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import type { Unit, UnitCategory } from '@/types';
import { isEvFuelEconomyUnit, unitData } from '@/lib/unit-data';
import { getCategoryPath } from '@/lib/category-info';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import type { FxContext } from '@/lib/conversion-formula';
import type { CurrencyCode } from '@/lib/fx';
import { getServerFxRates } from '@/lib/server-fx';
import { getFuelEconomyDefaultValue } from '@/lib/ev-models';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import { getSameUnits } from '@/lib/unit-notations';
import { unitNameInSentence } from '@/lib/unit-label';
import {
  UNITS_PATH,
  getUnitDefaultTarget,
  getUnitDefinition,
  getUnitPagePath,
  getUnitPresets,
  listUnitPages,
  resolveUnitPage,
  type UnitDefinition,
} from '@/lib/unit-pages';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { UnitValueTable } from '@/components/unit-value-table';

type PageProps = {
  params: Promise<{ categorySlug: string; unitSlug: string }>;
};

// One page per unit (SI prefixes aside), pre-built like the pair pages: force-static, and
// dynamicParams = false, so a slug that isn't canonical (mass/KG) falls through to
// ../[...slug]/page.tsx, which 308s it to the canonical page or 404s. Currency pages show the ECB
// rates and revalidate hourly (fetchFxRates uses next.revalidate = 3600); the rest stay static
// until the next deploy.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return listUnitPages().map(({ categorySlug, unitSlug }) => ({ categorySlug, unitSlug }));
}

const loadPage = async (categorySlug: string, unitSlug: string) => {
  const resolved = resolveUnitPage(categorySlug, unitSlug);
  if (!resolved) return null;
  const { category, unit } = resolved;
  const fxRates = category === 'Currency' ? await getServerFxRates() : null;
  const fxContext: FxContext | null = fxRates ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates } : null;
  const definition = getUnitDefinition(category, unit, fxContext && fxRates ? { context: fxContext, date: fxRates.date } : null);
  const targetSymbol = getUnitDefaultTarget(category, unit.symbol);
  const target = unitData[category].units.find((candidate) => candidate.symbol === targetSymbol);
  return { ...resolved, fxContext, definition, targetSymbol, targetName: target?.name ?? targetSymbol };
};

const categoryNameOf = (category: UnitCategory) => unitData[category].name;

// "1 ft = 0.3048 m", "The kilogram (kg) is the unit every other mass unit is defined in".
const describeDefinition = (category: UnitCategory, unit: Unit, definition: UnitDefinition): string => {
  if (definition.text) return definition.text;
  const subject = `The ${unitNameInSentence(unit.name)} (${unit.symbol}) is`;
  if (!definition.isReference) {
    return `${subject} ${category === 'Currency' ? 'a currency' : `a ${categoryNameOf(category).toLowerCase()} unit`}`;
  }
  if (category === 'Currency') return `${subject} the base currency of the ECB reference rates`;
  if (category === 'Fuel Economy') {
    return `${subject} the unit the other ${isEvFuelEconomyUnit(unit.symbol) ? 'electric vehicle' : 'liquid-fuel'} units are defined in`;
  }
  return `${subject} the unit every other ${categoryNameOf(category).toLowerCase()} unit is defined in`;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { categorySlug, unitSlug } = await params;
  const page = await loadPage(categorySlug, unitSlug);
  if (!page) return {};
  const { category, unit, definition, targetSymbol, canonicalPath } = page;
  const categoryName = categoryNameOf(category).toLowerCase();
  const title = `${unit.name} (${unit.symbol}): Definition and Conversions`;
  const description = `${describeDefinition(category, unit, definition)}. ${unit.name} in every ${
    category === 'Currency' ? 'other currency' : `other ${categoryName} unit`
  }, and the usual conversion, ${unit.symbol} to ${targetSymbol}.`;
  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: { title: `${title} | SwapUnits`, description, url: canonicalPath, siteName: 'SwapUnits', type: 'article' },
    twitter: { card: 'summary_large_image', title: `${title} | SwapUnits`, description },
  };
}

export default async function UnitPage({ params }: PageProps) {
  const { categorySlug, unitSlug } = await params;
  const page = await loadPage(categorySlug, unitSlug);
  if (!page) notFound();

  // Only canonical slugs are rendered here. On a case-insensitive disk (macOS, not App Hosting's
  // Linux), a request for mass/KG finds kg's files and re-renders them under the other slug; fail
  // instead, so Next keeps the cached page (as the pair pages do).
  if (!page.isCanonical) {
    throw new Error(`Unit page rendered for non-canonical slug "${categorySlug}/${unitSlug}" (expected "${page.canonicalPath}")`);
  }

  const { category, unit, definition, fxContext, targetSymbol, targetName, canonicalPath } = page;
  const categoryName = categoryNameOf(category);
  const categoryPath = getCategoryPath(category);
  const notations = unit.alsoWrittenAs ?? [];
  const sameUnits = getSameUnits(category, unit.symbol);
  const presets = getUnitPresets(category, unit.symbol).filter(
    (preset) => !(preset.fromUnit === unit.symbol && preset.toUnit === targetSymbol),
  );
  const otherUnits = unitData[category].units
    .filter((other) => other.symbol !== unit.symbol)
    .map((other) => ({
      symbol: other.symbol,
      name: other.name,
      href: getUnitPagePath(category, other.symbol),
      pairHref: buildConversionPairUrl(category, unit.symbol, other.symbol),
    }));
  // Fuel economy starts from a realistic amount (a 30 MPG car, a 25 kWh/100mi EV) as its pair pages do.
  const initialValue = (category === 'Fuel Economy' ? getFuelEconomyDefaultValue(unit.symbol) : null) ?? 1;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'All units', url: UNITS_PATH },
    { name: unit.name, url: canonicalPath },
  ]);

  const facts: Array<{ label: string; value: React.ReactNode }> = [
    { label: 'Symbol', value: <span className="font-mono">{unit.symbol}</span> },
    {
      label: 'Category',
      value: (
        <Link href={categoryPath} className="font-semibold text-primary-text transition hover:text-primary-text/80">
          {categoryName}
        </Link>
      ),
    },
    {
      label: 'Definition',
      value: definition.isReference ? (
        <>
          Base unit
          {definition.note && <span className="block text-xs text-muted-foreground">{definition.note}</span>}
        </>
      ) : (
        <>
          <span className="font-mono">{definition.text ?? 'Rate unavailable right now'}</span>
          {definition.note && <span className="block text-xs text-muted-foreground">{definition.note}</span>}
        </>
      ),
    },
  ];
  if (unit.unitType === 'direct_efficiency' || unit.unitType === 'inverse_consumption') {
    facts.push({
      label: 'Reads',
      value: unit.unitType === 'direct_efficiency' ? 'Higher is more efficient' : 'Lower is more efficient',
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CategoryTopbarBridge />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="transition hover:text-primary-text">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={UNITS_PATH} className="transition hover:text-primary-text">
                All units
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="text-foreground">{unit.name}</span>
            </li>
          </ol>
        </nav>

        <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            {categoryName}
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {unit.name} <span className="text-muted-foreground">({unit.symbol})</span>
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">{describeDefinition(category, unit, definition)}.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={buildConversionPairUrl(category, unit.symbol, targetSymbol)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {unit.symbol}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
              {targetSymbol}
              <span className="sr-only">
                ({unit.name} to {targetName})
              </span>
            </Link>
            <Link
              href={categoryPath}
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
            >
              {categoryName} converter
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="unit-facts">
          <h2 id="unit-facts" className="text-xl font-semibold text-foreground">
            Details
          </h2>
          <dl className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card text-sm">
            {facts.map((fact) => (
              <div key={fact.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-medium text-muted-foreground">{fact.label}</dt>
                <dd className="text-foreground">{fact.value}</dd>
              </div>
            ))}
            {notations.length > 0 && (
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-medium text-muted-foreground">Also written</dt>
                <dd>
                  <ul className="space-y-1">
                    {notations.map((notation) => (
                      <li key={notation.text} className="text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground">{notation.text}</span> {notation.why}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
            {sameUnits.length > 0 && (
              <div className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-medium text-muted-foreground">Same unit as</dt>
                <dd className="text-muted-foreground">
                  {sameUnits.map((other, index) => (
                    <React.Fragment key={other.symbol}>
                      {index > 0 && ', '}
                      <Link href={getUnitPagePath(category, other.symbol)} className="font-mono font-semibold text-foreground transition hover:text-primary-text">
                        {other.symbol}
                      </Link>{' '}
                      ({other.name}): 1 {unit.symbol} = 1 {other.symbol} exactly
                    </React.Fragment>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="space-y-4" aria-labelledby="unit-values">
          <div className="space-y-1">
            <h2 id="unit-values" className="text-xl font-semibold text-foreground">
              {unit.symbol} in every other {category === 'Currency' ? 'currency' : `${categoryName.toLowerCase()} unit`}
            </h2>
            <p className="text-sm text-muted-foreground">
              Change the amount to recalculate. A value opens its conversion page with the amount filled in.
              {category === 'Fuel Economy' &&
                ' Between fuel and electric units the values use the EPA equivalence of 33.705 kWh per US gallon of gasoline.'}
              {category === 'Currency' && definition.note && ` ${definition.note}.`}
            </p>
          </div>
          {category === 'Currency' && !fxContext ? (
            <p className="rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground">
              Today&apos;s ECB rates could not be loaded. The{' '}
              <Link href={categoryPath} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                currency converter
              </Link>{' '}
              fetches them live.
            </p>
          ) : (
            <UnitValueTable
              category={category}
              symbol={unit.symbol}
              unitName={unit.name}
              units={otherUnits}
              initialValue={initialValue}
              fxContext={fxContext}
            />
          )}
        </section>

        {presets.length > 0 && (
          <section className="space-y-3" aria-labelledby="unit-presets">
            <h2 id="unit-presets" className="text-xl font-semibold text-foreground">
              Popular conversions with {unit.symbol}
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
