import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/i18n/config';
import { localeParam } from '@/i18n/server';
import { UnitPage, listUnitPageParams, unitPageMetadata, type UnitPageParams } from '@/components/pages/unit-page';

// English unit pages (/units/<category>/<unit>); translated ones are served by ../../t-units.
// Pre-built like the pair pages: force-static, and dynamicParams = false, so a slug that isn't
// canonical (mass/KG) falls through to ../[...slug]/page.tsx, which 308s it to the canonical page
// or 404s.
export const dynamic = 'force-static';
export const dynamicParams = false;

// Other languages get one placeholder (a 404 at an internal path the rewrite never reaches): Next
// prerenders nothing for a route when any parent locale yields no params.
export function generateStaticParams({ params }: { params: { locale: string } }) {
  const units = params.locale === DEFAULT_LOCALE ? listUnitPageParams() : listUnitPageParams().slice(0, 1);
  return units.map((unit) => ({ locale: params.locale, ...unit }));
}

type PageProps = { params: Promise<UnitPageParams> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { categorySlug, unitSlug } = await params;
  const locale = await localeParam(params);
  return locale === DEFAULT_LOCALE ? unitPageMetadata(locale, categorySlug, unitSlug) : {};
}

export default async function Page({ params }: PageProps) {
  const { categorySlug, unitSlug } = await params;
  const locale = await localeParam(params);
  if (locale !== DEFAULT_LOCALE) notFound();
  return <UnitPage locale={locale} categorySlug={categorySlug} unitSlug={unitSlug} />;
}
