import { notFound, permanentRedirect } from 'next/navigation';
import { resolveUnitPage } from '@/lib/unit-pages';
import { localizePath } from '@/i18n/config';
import { localeParam } from '@/i18n/server';

// Fallback for /units/<category>/<anything> that isn't a pre-rendered unit page (../[unitSlug]
// sets dynamicParams = false, so Next moves on to this catch-all). Other capitalisations and
// URL-encoded or raw symbols (mass/KG, temperature/%C2%B0C) 308 to the canonical page; anything
// else gets the 404 page.

type PageProps = {
  params: Promise<{ locale: string; categorySlug: string; slug: string[] }>;
};

export default async function UnitPageFallback({ params }: PageProps) {
  const { categorySlug, slug } = await params;
  const resolved = slug.length === 1 ? resolveUnitPage(categorySlug, slug[0]) : null;

  // A canonical slug that lands here wasn't pre-rendered; redirecting it to itself would loop.
  if (!resolved || resolved.isCanonical) {
    notFound();
  }

  permanentRedirect(localizePath(resolved.canonicalPath, await localeParam(params)));
}
