import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import type { UnitCategory } from '@/types';
import { categoryDisplayOrder, unitData } from '@/lib/unit-data';
import { getCategoryPath } from '@/lib/category-info';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import type { CurrencyCode } from '@/lib/fx';
import { getServerFxRates } from '@/lib/server-fx';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import { UNITS_PATH, getUnitDefaultTarget, getUnitDefinition, listUnitPages } from '@/lib/unit-pages';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { UnitsIndex, type UnitsIndexRow } from '@/components/units-index';

// Every unit on the site, A–Z: what it is in its category's reference unit and the conversion it's
// usually wanted for. Pre-built; the currency rows show the ECB rate, so like the currency pair
// pages this page revalidates hourly (fetchFxRates uses next.revalidate = 3600).

const title = 'All Units A–Z: Definitions and Default Conversions';
const description =
  'Every unit SwapUnits converts, A to Z: its symbol, its definition in the base unit of its category (1 ft = 0.3048 m) and the conversion people usually want it for.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: UNITS_PATH },
  openGraph: {
    title: `${title} | SwapUnits`,
    description,
    url: UNITS_PATH,
    siteName: 'SwapUnits',
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | SwapUnits`,
    description,
  },
};

const categoryName = (category: UnitCategory) => unitData[category].name;

export default async function UnitsPage() {
  const fxRates = await getServerFxRates();
  const fx = fxRates ? { context: { base: fxRates.base as CurrencyCode, rates: fxRates.rates }, date: fxRates.date } : null;

  const rows: UnitsIndexRow[] = listUnitPages()
    .map(({ category, unit, path }) => {
      const definition = getUnitDefinition(category, unit, fx);
      const targetSymbol = getUnitDefaultTarget(category, unit.symbol);
      const target = unitData[category].units.find((candidate) => candidate.symbol === targetSymbol);
      return {
        href: path,
        name: unit.name,
        symbol: unit.symbol,
        notations: (unit.alsoWrittenAs ?? []).map((notation) => notation.text),
        category,
        categoryName: categoryName(category),
        categoryHref: getCategoryPath(category),
        definition: definition.text,
        isReference: definition.isReference,
        note: definition.note,
        target: {
          symbol: targetSymbol,
          name: target?.name ?? targetSymbol,
          href: buildConversionPairUrl(category, unit.symbol, targetSymbol),
        },
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.categoryName.localeCompare(b.categoryName));

  const categories = categoryDisplayOrder
    .filter((category) => category !== 'SI Prefixes')
    .map((category) => ({ value: category, label: categoryName(category) }));

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'All units', url: UNITS_PATH },
  ]);

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CategoryTopbarBridge />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition hover:text-primary-text">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="text-foreground">All units</span>
            </li>
          </ol>
        </nav>

        <section className="space-y-3 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            Reference
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">All units A–Z</h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            All {rows.length} units SwapUnits converts, across {categories.length} categories. Each one is
            defined in its category&apos;s base unit (1 ft = 0.3048 m exactly), and its default conversion opens the
            pair people usually want. Open a unit for its value in every other unit of the category.
          </p>
          <p className="text-sm text-muted-foreground">
            Same unit, different notation (N/mm² and MPa, cc and cm³)? See{' '}
            <Link href="/unit-notations" className="font-semibold text-primary-text transition hover:text-primary-text/80">
              unit notations
            </Link>
            .
          </p>
        </section>

        <UnitsIndex rows={rows} categories={categories} />
      </div>
      <Footer />
    </div>
  );
}
