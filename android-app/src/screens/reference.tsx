import * as React from 'react';

import NistSiTenfoldPage from '@/app/[locale]/standards/nist-si-tenfold/page';
import { ConversionPairPageContent } from '@/components/conversion-pair-page-content';
import { UnitNotationsContent } from '@/components/unit-notations-content';
import { CategoryCopyProvider } from '@/i18n/components';
import { useLocale } from '@/i18n/hooks';
import { categoryCopyFile, type CategoryCopy } from '@/i18n/locale-bundle';
import { getCategorySlug } from '@/lib/category-slugs';
import { resolveConversionPairPage } from '@/lib/conversion-pairs';
import type { FxRatesResponse } from '@/lib/fx';
import { buildCurrencyRateMessages, buildFormulaInsightMessages, buildQuickTableHintMessages } from '@/lib/pair-metadata';
import { buildPairCopy, buildPairPageData } from '@/lib/pair-page-data';
import { pairUsesLiveRates, usesBtcPrice } from '@/lib/unit-data';

import type { ReferencePage } from '../router';
import { Loading } from './loading';

// The website's reference pages as the site renders them (its top bar and footer are stubbed out
// in vite.config.ts): a pair page, the unit notations and the SI prefix table. Loaded when one is
// opened.

const CATEGORY_COPIES = import.meta.glob<CategoryCopy>('../../../src/i18n/locales/*/category-copy/*.json', { import: 'default' });

/** A category's copy in a language (its page title on the pair page), or null for English. */
function loadCategoryCopy(locale: string, slug: string): Promise<CategoryCopy | null> {
  const load = CATEGORY_COPIES[`../../../src/i18n/locales/${locale}/category-copy/${categoryCopyFile(slug)}.json`];
  return load ? load().catch(() => null) : Promise.resolve(null);
}

type Rates = { rates: FxRatesResponse; at: number };

const RATES_TIMEOUT_MS = 8000;
const RATES_REUSE_MS = 10 * 60 * 1000;
const ratesCache = new Map<boolean, Rates>();

/** The latest rates from the site's API (with the BTC price for Bitcoin), reused for a few minutes; null offline. */
async function loadRates(btc: boolean): Promise<Rates | null> {
  const cached = ratesCache.get(btc);
  if (cached && Date.now() - cached.at < RATES_REUSE_MS) return cached;
  const request = fetch(`/api/fx?base=EUR${btc ? '&btc=1' : ''}`)
    .then((response) => (response.ok ? (response.json() as Promise<FxRatesResponse>) : null))
    .catch(() => null);
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), RATES_TIMEOUT_MS));
  const rates = await Promise.race([request, timeout]);
  if (!rates) return null;
  const entry = { rates, at: Date.now() };
  ratesCache.set(btc, entry);
  return entry;
}

type PairProps = React.ComponentProps<typeof ConversionPairPageContent>;

/** A pair page. As the website's server does before rendering: the rates a currency pair needs, and the category's copy. */
function PairScreen({ categorySlug, pairSlug, locale }: { categorySlug: string; pairSlug: string; locale: string }) {
  const [page, setPage] = React.useState<{ props: PairProps; copy: CategoryCopy | null } | null>(null);

  React.useEffect(() => {
    const resolved = resolveConversionPairPage(categorySlug, pairSlug);
    if (!resolved) return;
    let cancelled = false;
    const { category, fromUnit, toUnit } = resolved;
    const slug = getCategorySlug(category);
    void Promise.all([
      pairUsesLiveRates(category, fromUnit.symbol, toUnit.symbol) ? loadRates(usesBtcPrice(category)) : null,
      locale === 'en' ? null : loadCategoryCopy(locale, slug),
      // The English title, the fallback of the copy's; category-info holds every category's copy, so only now.
      import('@/lib/category-info').then((module) => module.getCategoryInfo(category).title),
    ]).then(([rates, copy, title]) => {
      if (cancelled) return;
      const pairCopy = buildPairCopy(resolved, rates?.rates ?? null);
      const data = buildPairPageData(resolved, pairCopy);
      setPage({
        copy,
        props: {
          categoryInfo: { category, slug, title },
          fromSymbol: fromUnit.symbol,
          toSymbol: toUnit.symbol,
          fromUnit: { symbol: fromUnit.symbol, name: fromUnit.name },
          toUnit: { symbol: toUnit.symbol, name: toUnit.name },
          formulaInsight: buildFormulaInsightMessages(pairCopy),
          quickTableHint: buildQuickTableHintMessages(pairCopy),
          rateSummary: rates ? buildCurrencyRateMessages(pairCopy) : null,
          ...data,
          initialFxRates: rates?.rates ?? null,
          initialFxRatesRenderedAt: rates?.at ?? null,
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [categorySlug, pairSlug, locale]);

  if (!page) return <Loading />;
  return (
    <CategoryCopyProvider copies={{ [page.props.categoryInfo.slug]: page.copy }}>
      <ConversionPairPageContent {...page.props} />
    </CategoryCopyProvider>
  );
}

export default function ReferenceScreen({ page }: { page: ReferencePage }) {
  const { locale } = useLocale();
  if (page === 'notations') return <UnitNotationsContent />;
  if (page === 'si-prefixes') return <NistSiTenfoldPage />;
  // app-reference: the app's flatter look for the pair page (app.css). Keyed, so another pair (or
  // language) starts from its own loading state.
  return (
    <div className="app-reference">
      <PairScreen key={`${locale}:${page.categorySlug}/${page.pairSlug}`} {...page} locale={locale} />
    </div>
  );
}
