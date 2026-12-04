"use client";

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import type { CategoryInfo } from '@/lib/category-info';
import type { ConversionHistoryItem, Preset, UnitCategory, FavoriteItem, VehiclePreset, ConversionHistoryMeta } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SiteTopbar } from '@/components/site-topbar';
import { PairConverter, PairConverterHandle } from '@/components/pair-converter';
import { Footer } from '@/components/footer';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { useConversionHistory } from '@/hooks/use-conversion-history';
import { useFavorites } from '@/hooks/use-favorites';
import { copyTextToClipboard } from '@/lib/copy-to-clipboard';
import { useToast } from '@/hooks/use-toast';
import { formatFxDateLabel, formatSignificant } from '@/lib/conversion-formula';
import type { FxRatesResponse } from '@/lib/fx';
import { isEvInvolvingFuelEconomyPair, isEvFuelEconomyUnit, unitData } from '@/lib/unit-data';
import { VehiclePresetChips } from '@/components/vehicle-preset-chips';
import { EvRangeCostEstimator } from '@/components/ev-range-cost-estimator';
import { DataStorageExplainer } from '@/components/data-storage-explainer';
import { describePairNotationMessages, renderNotationMessage } from '@/lib/unit-notations';
import type { PairMessage } from '@/lib/pair-metadata';
import { useNames, useNumbers, useT, useLocale } from '@/i18n/hooks';
import { CategoryText } from '@/i18n/components';
import { LOCALE_INFO } from '@/i18n/config';

type ExampleRow = {
  input: number;
  output: number;
};

type SimpleUnit = {
  symbol: string;
  name: string;
};

type ConversionPairPageContentProps = {
  /** Only what the page shows: the full CategoryInfo (FAQ, copy) would be serialized into every pair page. */
  categoryInfo: Pick<CategoryInfo, 'category' | 'slug' | 'title'>;
  fromSymbol: string;
  toSymbol: string;
  fromUnit: SimpleUnit;
  toUnit: SimpleUnit;
  formulaInsight: PairMessage[];
  /** Intro under the quick table; depends on whether the pair is proportional, temperature or reciprocal. */
  quickTableHint: PairMessage[];
  /** Server-rendered rate line for currency pages, e.g. "1 USD = 0.92 EUR · 1 EUR = 1.08 USD (...)". */
  rateSummary?: PairMessage[] | null;
  /** The answer part of the page title ("1 kg = 2.20462 lb"), for the translated tab title. */
  titleAnswer?: string | null;
  /** Whether the English title carries "(kg to lb)". */
  titleWithSymbols?: boolean;
  exampleRows: ExampleRow[];
  reverseExampleRows: ExampleRow[];
  otherUnits: SimpleUnit[];
  navbarPresets: Preset[];
  /** Latest FX rates fetched on the server (currency pages only). */
  initialFxRates?: FxRatesResponse | null;
  /** Date.now() when the server rendered initialFxRates into the page. */
  initialFxRatesRenderedAt?: number | null;
  /** Converter's starting amount in the "from" unit (1 when omitted). */
  initialValue?: number;
};

// Significant digits rather than fixed decimals, so small values (1 µm = 0.000001 m) don't round to 0.
const formatNumber = (value: number): string => formatSignificant(value, 6);

const formatHistoryNumber = (num: number): string => {
  if (!isFinite(num)) return '-';
  const absNum = Math.abs(num);

  if (absNum > 1e7 || (absNum !== 0 && absNum < 1e-7)) {
    const exp = num.toExponential(4).replace('e', 'E');
    const match = exp.match(/^(-?\d(?:\.\d*)?)(0*)(E[+-]\d+)$/);
    if (match) {
      let coeff = match[1];
      const exponent = match[3];
      if (coeff.includes('.')) {
        coeff = coeff.replace(/0+$/, '');
        coeff = coeff.replace(/\.$/, '');
      }
      return coeff + exponent;
    }
    return exp;
  }

  const maxFractionDigits = absNum >= 1 ? 4 : 6;
  return num.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
};

// Value passed when a preset or favorite opens a pair page. Fuel Economy pages start from a
// realistic value of their own (see the pair page), so ?value=1 isn't forced there.
const presetValue = (category: UnitCategory): number | undefined =>
  category === 'Fuel Economy' ? undefined : 1;

// The tab title in the chosen language ("Kilograms to Pounds (kg to lb) – 1 kg = 2.20462 lb");
// the server's <title> is English. The English text is decided by buildPairTitle.
function PairDocumentTitle({
  fromUnit,
  toUnit,
  category,
  answer,
  withSymbols,
}: {
  fromUnit: SimpleUnit;
  toUnit: SimpleUnit;
  category: UnitCategory;
  answer: string | null;
  withSymbols: boolean;
}) {
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { locale } = useLocale();
  React.useEffect(() => {
    if (locale === 'en') return;
    const pair = t('{from} to {to}', {
      from: names.unitForCount(category, fromUnit.symbol, fromUnit.name, 2),
      to: names.unitForCount(category, toUnit.symbol, toUnit.name, 2),
    });
    const capitalized = pair.charAt(0).toUpperCase() + pair.slice(1);
    const withUnits = withSymbols
      ? t('{names} ({fromSymbol} to {toSymbol})', { names: capitalized, fromSymbol: fromUnit.symbol, toSymbol: toUnit.symbol })
      : capitalized;
    const translatedAnswer = answer === 'Exchange Rate' ? t('Exchange Rate') : answer ? numbers.text(answer) : null;
    const title = translatedAnswer ? `${withUnits} – ${translatedAnswer}` : withUnits;
    document.title = `${title} | SwapUnits`;
  }, [locale, t, names, numbers, category, fromUnit, toUnit, answer, withSymbols]);
  return null;
}

export function ConversionPairPageContent({
  categoryInfo,
  fromSymbol,
  toSymbol,
  fromUnit,
  toUnit,
  formulaInsight,
  quickTableHint,
  rateSummary,
  titleAnswer = null,
  titleWithSymbols = true,
  exampleRows,
  reverseExampleRows,
  otherUnits,
  navbarPresets,
  initialFxRates,
  initialFxRatesRenderedAt,
  initialValue,
}: ConversionPairPageContentProps) {
  const router = useRouter();
  const { history, addHistoryItem, clearHistory, isLoading: isLoadingHistory } = useConversionHistory();
  const { favorites, isLoadingFavorites } = useFavorites();
  const pairConverterRef = React.useRef<PairConverterHandle>(null);
  const { toast } = useToast();
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { locale } = useLocale();
  const [selectedVehicle, setSelectedVehicle] = React.useState<VehiclePreset | undefined>(undefined);

  const isEvPair =
    categoryInfo.category === 'Fuel Economy' && isEvInvolvingFuelEconomyPair(fromSymbol, toSymbol);
  // "torque units", "currencies": for headings such as "More torque conversions". categoryInfo.title
  // is the category page's title ("Torque Converter & Reference") and reads wrong inside a sentence.
  const categoryName = names
    .categoryInSentence(categoryInfo.category, unitData[categoryInfo.category]?.name ?? categoryInfo.category)
    .toLowerCase();
  // "MPa is also written N/mm² or MN/m².", "mL and cm³ are the same unit under two names: ..."
  const pairNotations = describePairNotationMessages(categoryInfo.category, fromSymbol, toSymbol).map((message) =>
    renderNotationMessage(message, t),
  );
  const isCurrency = categoryInfo.category === 'Currency';
  const unitLabel = (unit: SimpleUnit) => names.unit(categoryInfo.category, unit.symbol, unit.name);
  // Mid-sentence name: the English data name as written; other languages use the sentence form.
  const unitInSentence = (unit: SimpleUnit) =>
    locale === 'en' ? unit.name : names.unitInSentence(categoryInfo.category, unit.symbol, unit.name);
  // A sentence of the page as message segments: names, dates and numbers in the chosen language.
  const renderMessages = (segments: PairMessage[]): string =>
    segments
      .map((segment) => {
        const vars: Record<string, string | number> = { ...segment.vars };
        for (const [key, value] of Object.entries(vars)) {
          if (typeof value === 'string' && /^(formula|rates)$/.test(key)) vars[key] = numbers.text(value);
        }
        if ('fromName' in vars) vars.fromName = unitLabel(fromUnit);
        if ('toName' in vars) vars.toName = unitLabel(toUnit);
        if (segment.dateKey) vars.date = formatFxDateLabel(segment.dateKey, LOCALE_INFO[locale].intlLocale);
        return t(segment.message, vars);
      })
      .join(' ');
  const formatValue = (value: number) => numbers.text(formatNumber(value));
  const evUnitSymbol = isEvFuelEconomyUnit(fromSymbol) ? fromSymbol : toSymbol;

  const handleVehicleSelect = React.useCallback((preset: VehiclePreset, value: number) => {
    setSelectedVehicle(preset);
    pairConverterRef.current?.setValueForUnit(evUnitSymbol, value);
  }, [evUnitSymbol]);

  const navigateToPair = React.useCallback(
    (category: UnitCategory, from: string, to: string, value?: number | string | null) => {
      const url = buildConversionPairUrl(category, from, to);
      const qs = value !== undefined && value !== null ? `?value=${encodeURIComponent(String(value))}` : '';
      router.push(`${url}${qs}`);
    },
    [router],
  );

  const handleHistorySelect = React.useCallback((item: ConversionHistoryItem) => {
    if (item.meta?.kind === 'si-prefix') {
      const params = new URLSearchParams({
        from: item.meta.fromPrefixSymbol,
        to: item.meta.toPrefixSymbol,
        value: item.meta.inputText ?? String(item.fromValue),
      });
      router.push(`${item.meta.route}?${params.toString()}`);
      return;
    }
    navigateToPair(item.category as UnitCategory, item.fromUnit, item.toUnit, item.fromValue);
  }, [navigateToPair, router]);

  const handleCopyHistoryItem = React.useCallback(async (item: ConversionHistoryItem) => {
    const textToCopy = `${formatHistoryNumber(item.fromValue)} ${item.fromUnit} → ${formatHistoryNumber(item.toValue)} ${item.toUnit}`;
    if (!textToCopy) return;

    const copied = await copyTextToClipboard(textToCopy);
    if (copied) {
      toast({
        title: t('Copied!'),
        description: t('Conversion "{text}" copied to clipboard.', { text: textToCopy }),
        variant: 'confirmation',
        duration: 1500,
      });
    } else {
      toast({
        title: t('Copy failed'),
        description: t('Clipboard access is blocked. Please copy the text manually.'),
        variant: 'destructive',
      });
    }
  }, [toast, t]);

  const handleCopyResult = React.useCallback((payload: {
    category: UnitCategory;
    fromValue: number;
    fromUnit: string;
    toValue: number;
    toUnit: string;
    meta?: ConversionHistoryMeta;
  }) => {
    addHistoryItem(payload);
  }, [addHistoryItem]);

  const handleFavoriteSelect = React.useCallback((fav: FavoriteItem) => {
    navigateToPair(fav.category, fav.fromUnit, fav.toUnit, presetValue(fav.category));
  }, [navigateToPair]);

  const handlePresetSelect = React.useCallback(
    (preset: Preset | FavoriteItem) => {
      const category = preset.category as UnitCategory;
      navigateToPair(category, preset.fromUnit, preset.toUnit, presetValue(category));
    },
    [navigateToPair],
  );

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.12),transparent_55%),_radial-gradient(ellipse_at_bottom,_rgba(14,165,233,0.08),transparent_60%)]" />

      <PairDocumentTitle
        fromUnit={fromUnit}
        toUnit={toUnit}
        category={categoryInfo.category}
        answer={titleAnswer}
        withSymbols={titleWithSymbols}
      />

      <SiteTopbar
        presets={navbarPresets}
        history={history}
        isLoadingHistory={isLoadingHistory}
        onHistorySelect={handleHistorySelect}
        clearHistory={clearHistory}
        onCopyHistoryItem={handleCopyHistoryItem}
        favorites={favorites}
        isLoadingFavorites={isLoadingFavorites}
        onFavoriteSelect={handleFavoriteSelect}
        onPresetSelect={handlePresetSelect}
      />

      <main className="flex-1">
        <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-10">
          <nav aria-label={t('Breadcrumb')} className="text-sm text-muted-foreground">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="transition hover:text-primary">
                  {t('Home')}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/measurements/${categoryInfo.slug}`}
                  className="transition hover:text-primary"
                >
                  <CategoryText slug={categoryInfo.slug} field="title">{categoryInfo.title}</CategoryText>
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <span className="text-foreground">
                  {fromSymbol} → {toSymbol}
                </span>
              </li>
            </ol>
          </nav>

          <section className="hidden space-y-5 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg sm:block">
            <div className="space-y-3">
              <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-primary">
                <CategoryText slug={categoryInfo.slug} field="title">{categoryInfo.title}</CategoryText>
              </Badge>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {t('Convert {from} to {to}', { from: fromSymbol, to: toSymbol })}
              </h1>
              <p className="text-base text-muted-foreground sm:text-lg">
                {t(
                  'Use the live converter below to translate between {fromName} ({fromSymbol}) and {toName} ({toSymbol}). Scroll further for quick examples, formula tips, and related units.',
                  {
                    fromName: unitInSentence(fromUnit),
                    fromSymbol,
                    toName: unitInSentence(toUnit),
                    toSymbol,
                  },
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-background px-4 py-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{t('Formula insight:')}</span>{' '}
              {renderMessages(formulaInsight)}
            </div>
          </section>

          <section>
            <PairConverter
              ref={pairConverterRef}
              category={categoryInfo.category}
              fromUnit={fromUnit}
              toUnit={toUnit}
              initialFxRates={initialFxRates}
              initialFxRatesRenderedAt={initialFxRatesRenderedAt}
              initialValue={initialValue}
              onCopyResult={handleCopyResult}
            />
          </section>

          {/* Below the converter rather than in the header, which phones don't show. */}
          {pairNotations.length > 0 && (
            <p className="rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{t('Notation:')}</span> {pairNotations.join(' ')}{' '}
              <Link href="/unit-notations" className="font-semibold text-primary-text transition hover:text-primary-text/80">
                {t('All unit notations')}
              </Link>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:text-primary"
            >
              {t('Back to main converter')}
            </Link>
          </div>

          {isEvPair && (
            <VehiclePresetChips
              unitSymbol={evUnitSymbol}
              selectedId={selectedVehicle?.id}
              onSelect={handleVehicleSelect}
            />
          )}

          {isEvPair && <EvRangeCostEstimator initialVehicle={selectedVehicle} />}

          {categoryInfo.category === 'Data Storage' && (
            <DataStorageExplainer fromSymbol={fromSymbol} toSymbol={toSymbol} />
          )}

          {exampleRows.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold text-foreground">
                  {t('{from} to {to} quick table', { from: fromSymbol, to: toSymbol })}
                </h2>
                {rateSummary && (
                  <p className="text-sm font-medium text-foreground">{renderMessages(rateSummary)}</p>
                )}
                <p className="text-sm text-muted-foreground">{renderMessages(quickTableHint)}</p>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{unitLabel(fromUnit)} ({fromSymbol})</TableHead>
                    <TableHead>{unitLabel(toUnit)} ({toSymbol})</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {exampleRows.map((row, index) => (
                    <TableRow key={`forward-${index}`}>
                      <TableCell className="font-medium text-foreground">
                        {formatValue(row.input)} {fromSymbol}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatValue(row.output)} {toSymbol}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          )}

          {reverseExampleRows.length > 0 && (
            <section className="space-y-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold text-foreground">
                  {t('{to} back to {from}', { from: fromSymbol, to: toSymbol })}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t('Use the reverse table when double-checking calculations or undoing a conversion.')}
                </p>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{unitLabel(toUnit)} ({toSymbol})</TableHead>
                    <TableHead>{unitLabel(fromUnit)} ({fromSymbol})</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reverseExampleRows.map((row, index) => (
                    <TableRow key={`reverse-${index}`}>
                      <TableCell className="font-medium text-foreground">
                        {formatValue(row.input)} {toSymbol}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatValue(row.output)} {fromSymbol}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          )}

          {otherUnits.length > 0 && (
            <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-6 shadow-sm">
              <h2 className="text-xl font-semibold text-foreground">{t('More {category} conversions', { category: categoryName })}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {otherUnits.slice(0, 6).map((unit) => (
                  <Link
                    key={unit.symbol}
                    href={buildConversionPairUrl(categoryInfo.category, fromSymbol, unit.symbol)}
                    className="group rounded-2xl border border-border/60 bg-background px-4 py-3 text-sm transition hover:border-primary/60 hover:bg-primary/5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {fromSymbol} → {unit.symbol}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t('Convert into {name} without leaving SwapUnits.', { name: unitInSentence(unit) })}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-3xl border border-primary/40 bg-primary/5 px-6 py-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">
                  {isCurrency ? t('Compare all currencies') : t('Compare all {category} units', { category: categoryName })}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {isCurrency
                    ? t('See every currency side by side, with reference tables, tips and answers to common questions.')
                    : t('See every {category} unit side by side, with reference tables, tips and answers to common questions.', {
                        category: categoryName,
                      })}
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href={`/measurements/${categoryInfo.slug}`}>
                  {t('Open category guide')}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </section>

        </div>
      </main>

      <Footer />
    </div>
  );
}
