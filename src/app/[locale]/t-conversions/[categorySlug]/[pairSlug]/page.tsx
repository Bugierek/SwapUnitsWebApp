import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { LAUNCH_PATHS } from '@/i18n/rollout';
import { listAllConversionPairs } from '@/lib/conversion-pairs';
import { localeParam } from '@/i18n/server';
import { PairPage, pairPageMetadata, type PairPageParams } from '@/components/pages/pair-page';

// Translated pair pages: /<locale>/conversions/<category>/<pair> is rewritten here by
// next.config.ts (which also redirects this folder's own URL away). Only the launch pairs
// (src/i18n/rollout.ts) are prebuilt; every other pair renders on its first request and is cached
// from then on (force-static with dynamicParams on). Unknown slugs 404, non-canonical ones get the canonical page
// and its canonical link (a cached redirect breaks on App Hosting, see PairPage).
export const dynamic = 'force-static';
export const dynamicParams = true;

// English gets one placeholder (a 404): Next prerenders nothing for a route when any parent locale
// yields no params.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const launched = listAllConversionPairs().filter(({ categorySlug, pairSlug }) => LAUNCH_PATHS.has(`/conversions/${categorySlug}/${pairSlug}`));
  return (params.locale === DEFAULT_LOCALE ? launched.slice(0, 1) : launched).map(({ categorySlug, pairSlug }) => ({
    locale: params.locale,
    categorySlug,
    pairSlug,
  }));
}

type PageProps = { params: Promise<PairPageParams> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  if (locale === DEFAULT_LOCALE) return {};
  const { categorySlug, pairSlug } = await params;
  return pairPageMetadata(locale, categorySlug, pairSlug);
}

export default async function TranslatedPairPage({ params }: PageProps) {
  const locale = await localeParam(params);
  if (locale === DEFAULT_LOCALE) notFound();
  const { categorySlug, pairSlug } = await params;
  return <PairPage locale={locale} categorySlug={categorySlug} pairSlug={pairSlug} />;
}
