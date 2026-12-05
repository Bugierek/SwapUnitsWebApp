import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { LAUNCH_PATHS } from '@/i18n/rollout';
import { listUnitPages } from '@/lib/unit-pages';
import { localeParam } from '@/i18n/server';
import { UnitPage, unitPageMetadata, type UnitPageParams } from '@/components/pages/unit-page';

// Translated unit pages: /<locale>/units/<category>/<unit> is rewritten here by next.config.ts
// (which also redirects this folder's own URL away). Unit pages in the launch set
// (src/i18n/rollout.ts) are prebuilt; the rest render on their first request and are cached from
// then on. Unknown slugs 404, non-canonical ones get the canonical page
// and its canonical link (a cached redirect breaks on App Hosting, see PairPage).
export const dynamic = 'force-static';
export const dynamicParams = true;

// The launch set has no unit pages yet, and Next prerenders nothing for a route when any parent
// locale yields no params: so every language gets the launched unit pages, or one placeholder
// (in English a 404, in another language a page that would be rendered on its first request anyway).
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const pages = listUnitPages();
  const launched = pages.filter(({ path }) => LAUNCH_PATHS.has(path));
  const chosen = params.locale === DEFAULT_LOCALE || launched.length === 0 ? pages.slice(0, 1) : launched;
  return chosen.map(({ categorySlug, unitSlug }) => ({ locale: params.locale, categorySlug, unitSlug }));
}

type PageProps = { params: Promise<UnitPageParams> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  if (locale === DEFAULT_LOCALE) return {};
  const { categorySlug, unitSlug } = await params;
  return unitPageMetadata(locale, categorySlug, unitSlug);
}

export default async function TranslatedUnitPage({ params }: PageProps) {
  const locale = await localeParam(params);
  if (locale === DEFAULT_LOCALE) notFound();
  const { categorySlug, unitSlug } = await params;
  return <UnitPage locale={locale} categorySlug={categorySlug} unitSlug={unitSlug} />;
}
