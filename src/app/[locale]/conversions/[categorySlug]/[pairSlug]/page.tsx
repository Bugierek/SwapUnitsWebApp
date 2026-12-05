import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { localeParam } from '@/i18n/server';
import { PairPage, listPairPageParams, pairPageMetadata, type PairPageParams } from '@/components/pages/pair-page';

// English pair pages (/conversions/<category>/<pair>, rewritten to /en/... by next.config.ts).
// Translated ones are served by ../../t-conversions (rewritten from /<locale>/conversions/...).
//
// Every canonical pair page is pre-rendered at build time and served as static HTML:
// - force-static: nothing here reads request data, so the page is the same for everyone.
// - Nothing on this page reads searchParams. PairConverter applies ?value=, ?fxMode= and ?fxDate=
//   in the browser after hydration.
// - Currency pages are ISR: fetchFxRates uses next.revalidate = 3600, which caps those pages'
//   revalidate at 1 hour. Other pages fetch nothing and stay static until the next deploy.
// - dynamicParams = false: a slug that isn't canonical (degc-to-degf, usd-to-eur) or doesn't exist
//   isn't rendered here. Next falls through to ../[...slug]/page.tsx, which renders per request so
//   it can 308 to the canonical slug with the query string intact, or 404.
export const dynamic = 'force-static';
export const dynamicParams = false;

// Other languages get one placeholder (a 404 at an internal path the rewrite never reaches): Next
// prerenders nothing for a route when any parent locale yields no params.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const pairs = params.locale === DEFAULT_LOCALE ? listPairPageParams() : listPairPageParams().slice(0, 1);
  return pairs.map((pair) => ({ locale: params.locale, ...pair }));
}

type PageProps = { params: Promise<PairPageParams> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { categorySlug, pairSlug } = await params;
  const locale = await localeParam(params);
  return locale === DEFAULT_LOCALE ? pairPageMetadata(locale, categorySlug, pairSlug) : {};
}

export default async function ConversionPairPage({ params }: PageProps) {
  const { categorySlug, pairSlug } = await params;
  const locale = await localeParam(params);
  if (locale !== DEFAULT_LOCALE) notFound();
  return <PairPage locale={locale} categorySlug={categorySlug} pairSlug={pairSlug} />;
}
