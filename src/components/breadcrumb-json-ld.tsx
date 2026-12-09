'use client';

import { useLocale, useT } from '@/i18n/hooks';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import type { Crumb } from '@/components/site-breadcrumb';

/** Breadcrumb JSON-LD in the page's language: `trail` names are messages, URLs English paths. */
export function BreadcrumbJsonLd({ trail }: { trail: Crumb[] }) {
  const t = useT();
  const { locale } = useLocale();
  const jsonLd = buildBreadcrumbJsonLd(
    trail.map((item) => ({ name: t(item.name, item.vars), url: item.url })),
    locale,
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
