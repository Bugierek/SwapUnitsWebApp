'use client';

import { useLocale, useT } from '@/i18n/hooks';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';

/** Breadcrumb JSON-LD in the page's language: `trail` names are messages, URLs English paths. */
export function BreadcrumbJsonLd({ trail }: { trail: Array<{ name: string; url: string }> }) {
  const t = useT();
  const { locale } = useLocale();
  const jsonLd = buildBreadcrumbJsonLd(
    trail.map((item) => ({ ...item, name: t(item.name) })),
    locale,
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}
