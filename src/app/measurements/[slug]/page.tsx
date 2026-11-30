import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { getCategoryInfoBySlug, categoryInfoList } from '@/lib/category-info';
import { getPresetsForCategory, unitData } from '@/lib/unit-data';
import { convertNumericValue } from '@/lib/conversion-math';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import type { UnitCategory } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { UnitConverter } from '@/components/unit-converter';
import { getCategoryDefaultPair } from '@/lib/category-defaults';
import { getEvModels } from '@/lib/ev-models';
import { ScrollIntoViewOnMount } from '@/components/scroll-into-view-on-mount';
import { DataStorageExplainer } from '@/components/data-storage-explainer';
import { categoryHasNotations, describeUnitNotes } from '@/lib/unit-notations';
import { COMPOUND_CONVERTER_PATH, isDerivedCategory } from '@/lib/compound-units';
import { UNITS_PATH, getUnitPagePath } from '@/lib/unit-pages';
import dynamic from 'next/dynamic';


const CurrencyCategoryContent = dynamic(
  () => import('@/components/currency-category-content').then(mod => ({ default: mod.CurrencyCategoryContent }))
);

const FuelEconomyCategoryContent = dynamic(
  () => import('@/components/fuel-economy-category-content').then(mod => ({ default: mod.FuelEconomyCategoryContent }))
);

type CategoryPageParams = {
  slug: string;
};

type CategoryPageProps = {
  params: Promise<CategoryPageParams>;
};

const ratioFriendlyCategories: UnitCategory[] = [
  'Length',
  'Mass',
  'Time',
  'Pressure',
  'Area',
  'Volume',
  'Energy',
  'Speed',
  'Power',
  'Force',
  'Torque',
  'Density',
  'Data Storage',
  'Data Transfer Rate',
  'Bitcoin',
];

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 6,
});

const largeNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const decimalFormatter = (value: number): string => {
  if (!Number.isFinite(value)) {
    return '—';
  }

  const abs = Math.abs(value);
  if (abs !== 0 && (abs < 0.0001 || abs >= 1_000_000)) {
    return value.toExponential(4).replace('e', '×10^');
  }

  if (abs >= 1000) {
    return largeNumberFormatter.format(value);
  }

  return numberFormatter.format(value);
};

const isRatioConvertible = (category: UnitCategory): boolean =>
  ratioFriendlyCategories.includes(category);

const convertValue = (
  category: UnitCategory,
  value: number,
  fromSymbol: string,
  toSymbol: string,
): number | null => {
  const converted = convertNumericValue(category, fromSymbol, toSymbol, value);
  if (converted === null || !Number.isFinite(converted)) {
    return null;
  }
  return converted;
};

export function generateStaticParams(): Array<{ slug: string }> {
  // Skip full-path slugs (SI Prefixes -> "standards/nist-si-tenfold"), which have their own route.
  return categoryInfoList.filter((info) => !info.slug.includes('/')).map((info) => ({ slug: info.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await Promise.resolve(params);
  const info = getCategoryInfoBySlug(slug);
  if (!info) {
    return {};
  }
  // The root layout's title template appends "| SwapUnits" to `title`, but not to the
  // openGraph/twitter titles, so those carry the brand explicitly.
  const socialTitle = `${info.seo.title} | SwapUnits`;
  const canonicalPath = `/measurements/${info.slug}`;
  return {
    title: info.seo.title,
    description: info.seo.description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: socialTitle,
      description: info.seo.description,
      type: 'article',
      url: canonicalPath,
      siteName: 'SwapUnits',
    },
    // Without this, the layout's homepage twitter title/description apply to every category page.
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: info.seo.description,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await Promise.resolve(params);
  const info = getCategoryInfoBySlug(slug);
  if (!info) {
    notFound();
  }

  const unitEntry = unitData[info.category];
  if (!unitEntry) {
    notFound();
  }

  const units = unitEntry.units ?? [];
  const baseUnit = units.find((unit) => unit.factor === 1) ?? units[0];
  // "torque", "data storage": for headings like "Convert torque units instantly". (info.title is
  // the page title, "Torque Converter & Reference", which reads wrong inside a sentence.)
  const categoryName = unitEntry.name.toLowerCase();
  const defaultPair = getCategoryDefaultPair(info.category);
  const initialFromUnit = defaultPair?.fromUnit ?? units[0]?.symbol ?? '';
  const initialToUnit =
    defaultPair?.toUnit ??
    units.find((unit) => unit.symbol !== initialFromUnit)?.symbol ??
    initialFromUnit;
  const presets = getPresetsForCategory(info.category);
  const topPresets = presets.slice(0, 8);
  const conversionPairs = units.flatMap((fromUnit) =>
    units
      .filter((toUnit) => toUnit.symbol !== fromUnit.symbol)
      .map((toUnit) => ({
        from: fromUnit,
        to: toUnit,
        url: buildConversionPairUrl(info.category, fromUnit.symbol, toUnit.symbol),
      })),
  );
  const topbarPresets = topPresets;

  return (
    <div className="min-h-screen bg-background">
      <ScrollIntoViewOnMount targetId="category-locked-converter" offset={140} />
      <CategoryTopbarBridge presets={topbarPresets} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="transition hover:text-primary-text">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <span className="text-foreground">{info.title}</span>
          </li>
        </ol>
      </nav>

      <section className="space-y-6 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
        <div className="space-y-3">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            {info.heroTagline}
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {info.title}
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">{info.description}</p>
          <p className="text-sm text-muted-foreground">{info.intro}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text">Base unit</p>
            <p className="mt-2 text-xl font-semibold text-foreground">
              {baseUnit?.name ?? '—'}{' '}
              {baseUnit?.symbol && (
                <span className="text-sm font-medium text-muted-foreground">({baseUnit.symbol})</span>
              )}
            </p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text">Units covered</p>
            <p className="mt-2 text-xl font-semibold text-foreground">{units.length}</p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text">Popular conversions</p>
            <p className="mt-2 text-xl font-semibold text-foreground">{topPresets.length}</p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text">Ready to convert</p>
            <Link
              href="/#converter"
              className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
            >
              Open live converter
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {info.category === 'Currency' ? (
        <CurrencyCategoryContent
          category={info.category}
          initialFromUnit={initialFromUnit}
          initialToUnit={initialToUnit}
        />
      ) : (
        <section
          id="category-locked-converter"
          className="space-y-4 rounded-3xl border border-border/60 bg-card px-4 py-5 shadow-sm sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-foreground">Convert {categoryName} units instantly</h2>
              <p className="text-sm text-muted-foreground">
                This converter shows {categoryName} units only. Pick any two and get results immediately.
              </p>
            </div>
            <Link href="/#converter" className="text-sm font-semibold text-primary-text transition hover:text-primary-text/80">
              Open full converter
            </Link>
          </div>
          <UnitConverter
            lockedCategory={info.category}
            initialCategory={info.category}
            initialFromUnit={initialFromUnit}
            initialToUnit={initialToUnit}
            initialValue={1}
            hideFinder
            enableQuickstartTour={false}
          />
        </section>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:text-primary-text"
        >
          Back to main converter
        </Link>
      </div>

      {conversionPairs.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Conversion pair tiles</h2>
              <p className="text-sm text-muted-foreground">
                Jump directly to any {categoryName} conversion.
              </p>
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {conversionPairs.length} options
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {conversionPairs.map((pair) => (
              <Link
                key={`${pair.from.symbol}-${pair.to.symbol}`}
                href={pair.url}
                className="group flex flex-col gap-2 rounded-2xl border border-border/60 bg-background/80 px-4 py-3 text-left shadow-sm transition hover:border-primary/50 hover:bg-primary/5"
              >
                <span className="text-sm font-semibold text-foreground">
                  {pair.from.symbol} → {pair.to.symbol}
                </span>
                <span className="text-xs text-muted-foreground">
                  {pair.from.name} to {pair.to.name}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.25em] text-primary-text transition group-hover:text-primary-text/80">
                  View details
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Unit breakdown</h2>
            <p className="text-sm text-muted-foreground">
              Every unit below references the SI base value so you can compare readings quickly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {[
              categoryHasNotations(info.category) && { href: '/unit-notations', label: 'All unit notations' },
              // Units built from others (pressure is force per area): kN/cm² and the like.
              isDerivedCategory(info.category) && { href: COMPOUND_CONVERTER_PATH, label: 'Compound units' },
              { href: UNITS_PATH, label: 'All units A–Z' },
            ]
              .filter((link): link is { href: string; label: string } => Boolean(link))
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
                >
                  {link.label}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ))}
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead>Symbol</TableHead>
              <TableHead>1 unit in {baseUnit?.symbol ?? baseUnit?.name ?? 'base'}</TableHead>
              <TableHead>Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {units.map((unit) => {
              const relative = baseUnit
                ? unit.factor / (baseUnit.factor || 1)
                : unit.factor;
              const isBase = unit.symbol === baseUnit?.symbol;
              return (
                <TableRow key={unit.symbol}>
                  <TableCell className="font-medium text-foreground">
                    <Link href={getUnitPagePath(info.category, unit.symbol)} prefetch={false} className="transition hover:text-primary-text">
                      {unit.name}
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">{unit.symbol}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {isRatioConvertible(info.category) ? (
                      isBase ? (
                        `Reference unit`
                      ) : (
                        <>
                          {`1 ${unit.symbol} = ${decimalFormatter(relative)} ${baseUnit?.symbol ?? baseUnit?.name}`}
                        </>
                      )
                    ) : (
                      'See formulas below'
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {describeUnitNotes(info.category, unit) ?? '—'}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {info.category === 'Data Storage' && <DataStorageExplainer />}

      {topPresets.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Popular conversions</h2>
              <p className="text-sm text-muted-foreground">
                These presets mirror the quick actions available inside the SwapUnits converter.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/#converter">
                Launch converter
                <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conversion</TableHead>
                <TableHead>Example</TableHead>
                <TableHead>Reference page</TableHead>
                <TableHead>Why it matters</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topPresets.map((preset) => {
                const exampleValue = convertValue(info.category, 1, preset.fromUnit, preset.toUnit);
                const exampleText = exampleValue !== null
                  ? `1 ${preset.fromUnit} = ${decimalFormatter(exampleValue)} ${preset.toUnit}`
                  : 'Uses a dedicated formula—open the converter to calculate.';
                const pairUrl = buildConversionPairUrl(preset.category, preset.fromUnit, preset.toUnit);
                return (
                  <TableRow key={`${preset.category}-${preset.fromUnit}-${preset.toUnit}`}>
                    <TableCell className="font-medium text-foreground">{preset.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{exampleText}</TableCell>
                    <TableCell>
                      <Button asChild variant="outline" size="sm" className="rounded-full border-border/60">
                        <Link href={pairUrl} className="inline-flex items-center gap-1 text-xs font-semibold tracking-[0.2em]">
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      Ideal for quick checks inside the live converter.
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      )}

      {info.faq.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Frequently asked questions</h2>
          <div className="space-y-4">
            {info.faq.map((item, index) => (
              <details
                key={index}
                className="group rounded-2xl border border-border/60 bg-background/80 px-4 py-3 transition"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  <span>{item.question}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {info.category === 'Fuel Economy' && <FuelEconomyCategoryContent models={getEvModels()} />}

      <section className="rounded-3xl border border-primary/40 bg-primary/5 px-6 py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Ready to convert right now?</h2>
            <p className="text-sm text-muted-foreground">
              Head back to the SwapUnits converter to crunch numbers instantly and save your favorite presets.
            </p>
          </div>
          <Button asChild>
            <Link href="/#converter">
              Open the converter
              <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
      </div>
      <Footer />
    </div>
  );
}
