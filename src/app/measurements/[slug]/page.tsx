import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { getCategoryInfoBySlug, categoryInfoList } from '@/lib/category-info';
import { getOwnUnitsForCategory, getPresetsForCategory, pairUsesLiveRates, unitData, usesLiveRates } from '@/lib/unit-data';
import { unitNameInSentence } from '@/lib/unit-label';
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
import { categoryHasNotations, describeUnitNoteMessages, isRatioCategory } from '@/lib/unit-notations';
import { UnitNotesCell } from '@/components/unit-notes-cell';
import { COMPOUND_CONVERTER_PATH, isDerivedCategory } from '@/lib/compound-units';
import { UNITS_PATH, getUnitPagePath } from '@/lib/unit-pages';
import { msg } from '@/i18n/translate';
import { getCalculatorsForCategory } from '@/lib/calculators/registry';
import dynamic from 'next/dynamic';
import { T, N, UnitName, CategoryName, CategoryText, CategoryDocumentTitle, PairName } from '@/i18n/components';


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

  // Bitcoin's currencies are Currency's units: its table lists BTC and sat.
  const units = getOwnUnitsForCategory(info.category);
  const baseUnit = units.find((unit) => unit.factor === 1) ?? units[0];
  // "torque", "data storage", "R-value (insulation)": for headings like "Convert torque units
  // instantly". (info.title is the page title, "Torque Converter & Reference", which reads wrong
  // inside a sentence.)
  const categoryName = unitNameInSentence(unitEntry.name);
  const categoryNameNode = <CategoryName category={info.category} name={categoryName} />;
  const defaultPair = getCategoryDefaultPair(info.category);
  const initialFromUnit = defaultPair?.fromUnit ?? units[0]?.symbol ?? '';
  const initialToUnit =
    defaultPair?.toUnit ??
    units.find((unit) => unit.symbol !== initialFromUnit)?.symbol ??
    initialFromUnit;
  const presets = getPresetsForCategory(info.category);
  const topPresets = presets.slice(0, 8);
  // Every pair page of the category: Bitcoin's include BTC and sat against each currency, but not
  // two of its currencies (Currency's pages, as in the finder).
  const conversionPairs = unitEntry.units.flatMap((fromUnit) =>
    unitEntry.units
      .filter(
        (toUnit) =>
          toUnit.symbol !== fromUnit.symbol && !(fromUnit.unitType === 'currency' && toUnit.unitType === 'currency'),
      )
      .map((toUnit) => ({
        from: fromUnit,
        to: toUnit,
        url: buildConversionPairUrl(info.category, fromUnit.symbol, toUnit.symbol),
      })),
  );
  const topbarPresets = topPresets;

  return (
    <div className="min-h-screen bg-background">
      <CategoryDocumentTitle slug={info.slug} />
      <ScrollIntoViewOnMount targetId="category-locked-converter" offset={140} />
      <CategoryTopbarBridge presets={topbarPresets} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="transition hover:text-primary-text">
              <T>Home</T>
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <span className="text-foreground"><CategoryText slug={info.slug} field="title">{info.title}</CategoryText></span>
          </li>
        </ol>
      </nav>

      <section className="space-y-6 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
        <div className="space-y-3">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            <CategoryText slug={info.slug} field="heroTagline">{info.heroTagline}</CategoryText>
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            <CategoryText slug={info.slug} field="title">{info.title}</CategoryText>
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            <CategoryText slug={info.slug} field="description">{info.description}</CategoryText>
          </p>
          <p className="text-sm text-muted-foreground"><CategoryText slug={info.slug} field="intro">{info.intro}</CategoryText></p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text"><T>Base unit</T></p>
            <p className="mt-2 text-xl font-semibold text-foreground">
              {baseUnit ? <UnitName category={info.category} symbol={baseUnit.symbol} name={baseUnit.name} /> : '—'}{' '}
              {baseUnit?.symbol && (
                <span className="text-sm font-medium text-muted-foreground">({baseUnit.symbol})</span>
              )}
            </p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text"><T>Units covered</T></p>
            <p className="mt-2 text-xl font-semibold text-foreground">{unitEntry.units.length}</p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text"><T>Popular conversions</T></p>
            <p className="mt-2 text-xl font-semibold text-foreground">{topPresets.length}</p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-5 py-4">
            <p className="text-xs tracking-[0.2em] text-primary-text"><T>Ready to convert</T></p>
            <Link
              href="/#converter"
              className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
            >
              <T>Open live converter</T>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {usesLiveRates(info.category) ? (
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
              <h2 className="text-xl font-semibold text-foreground">
                <T vars={{ category: categoryNameNode }}>{'Convert {category} units instantly'}</T>
              </h2>
              <p className="text-sm text-muted-foreground">
                <T vars={{ category: categoryNameNode }}>
                  {'This converter shows {category} units only. Pick any two and get results immediately.'}
                </T>
              </p>
            </div>
            <Link href="/#converter" className="text-sm font-semibold text-primary-text transition hover:text-primary-text/80">
              <T>Open full converter</T>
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
          <T>Back to main converter</T>
        </Link>
      </div>

      {conversionPairs.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground"><T>Conversion pair tiles</T></h2>
              <p className="text-sm text-muted-foreground">
                <T vars={{ category: categoryNameNode }}>{'Jump directly to any {category} conversion.'}</T>
              </p>
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              <T vars={{ count: conversionPairs.length }}>{'{count} options'}</T>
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
                  <PairName category={info.category} from={pair.from.symbol} to={pair.to.symbol}>
                    {`${pair.from.name} to ${pair.to.name}`}
                  </PairName>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.25em] text-primary-text transition group-hover:text-primary-text/80">
                  <T>View details</T>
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
            <h2 className="text-xl font-semibold text-foreground"><T>Unit breakdown</T></h2>
            <p className="text-sm text-muted-foreground">
              <T>Every unit below references the SI base value so you can compare readings quickly.</T>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {[
              categoryHasNotations(info.category) && { href: '/unit-notations', label: msg('All unit notations') },
              // Units built from others (pressure is force per area): kN/cm² and the like.
              isDerivedCategory(info.category) && { href: COMPOUND_CONVERTER_PATH, label: msg('Compound units') },
              ...getCalculatorsForCategory(info.category).map((calculator) => ({ href: calculator.path, label: calculator.title })),
              { href: UNITS_PATH, label: msg('All units A–Z') },
            ]
              .filter((link): link is { href: string; label: string } => Boolean(link))
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
                >
                  <T text={link.label} />
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ))}
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead><T>Unit</T></TableHead>
              <TableHead><T>Symbol</T></TableHead>
              <TableHead>
                <T vars={{ unit: baseUnit?.symbol ?? baseUnit?.name ?? 'base' }}>{'1 unit in {unit}'}</T>
              </TableHead>
              <TableHead><T>Notes</T></TableHead>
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
                      <UnitName category={info.category} symbol={unit.symbol} name={unit.name} />
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">{unit.symbol}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {isRatioCategory(info.category) ? (
                      isBase ? (
                        <T>Reference unit</T>
                      ) : (
                        <>
                          <N>{`1 ${unit.symbol} = ${decimalFormatter(relative)} ${baseUnit?.symbol ?? baseUnit?.name}`}</N>
                        </>
                      )
                    ) : (
                      <T>See formulas below</T>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <UnitNotesCell messages={describeUnitNoteMessages(info.category, unit)} />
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
              <h2 className="text-xl font-semibold text-foreground"><T>Popular conversions</T></h2>
              <p className="text-sm text-muted-foreground">
                <T>These presets mirror the quick actions available inside the SwapUnits converter.</T>
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/#converter">
                <T>Launch converter</T>
                <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead><T>Conversion</T></TableHead>
                <TableHead><T>Example</T></TableHead>
                <TableHead><T>Reference page</T></TableHead>
                <TableHead><T>Why it matters</T></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topPresets.map((preset) => {
                const exampleValue = convertValue(info.category, 1, preset.fromUnit, preset.toUnit);
                const exampleText = exampleValue !== null
                  ? <N>{`1 ${preset.fromUnit} = ${decimalFormatter(exampleValue)} ${preset.toUnit}`}</N>
                  : pairUsesLiveRates(info.category, preset.fromUnit, preset.toUnit)
                    ? <T>Follows the live rate: open the converter to see it.</T>
                    : <T>Uses a dedicated formula—open the converter to calculate.</T>;
                const pairUrl = buildConversionPairUrl(preset.category, preset.fromUnit, preset.toUnit);
                return (
                  <TableRow key={`${preset.category}-${preset.fromUnit}-${preset.toUnit}`}>
                    <TableCell className="font-medium text-foreground">
                      <PairName category={preset.category} from={preset.fromUnit} to={preset.toUnit}>{preset.name}</PairName>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{exampleText}</TableCell>
                    <TableCell>
                      <Button asChild variant="outline" size="sm" className="rounded-full border-border/60">
                        <Link href={pairUrl} className="inline-flex items-center gap-1 text-xs font-semibold tracking-[0.2em]">
                          <T>Open</T>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <T>Ideal for quick checks inside the live converter.</T>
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
          <h2 className="text-xl font-semibold text-foreground"><T>Frequently asked questions</T></h2>
          <div className="space-y-4">
            {info.faq.map((item, index) => (
              <details
                key={index}
                className="group rounded-2xl border border-border/60 bg-background/80 px-4 py-3 transition"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  <span><CategoryText slug={info.slug} field="faqQuestion" index={index}>{item.question}</CategoryText></span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">
                  <CategoryText slug={info.slug} field="faqAnswer" index={index}>{item.answer}</CategoryText>
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {info.category === 'Fuel Economy' && <FuelEconomyCategoryContent models={getEvModels()} />}

      <section className="rounded-3xl border border-primary/40 bg-primary/5 px-6 py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground"><T>Ready to convert right now?</T></h2>
            <p className="text-sm text-muted-foreground">
              <T>Head back to the SwapUnits converter to crunch numbers instantly and save your favorite presets.</T>
            </p>
          </div>
          <Button asChild>
            <Link href="/#converter">
              <T>Open the converter</T>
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
