import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getCategoryInfo } from '@/lib/category-info';
import { getCategoryCopy, localeParam } from '@/i18n/server';
import { pageMetadata } from '@/i18n/metadata';

// page.tsx reads query params with useSearchParams() during render. Statically prerendered, that
// would bail out to client-only rendering (empty server HTML), so keep this route per-request.
export const dynamic = 'force-dynamic';

// page.tsx is a client component, so the route's metadata lives here. Copy comes from the SI
// Prefixes category info (translated: the category's copy file).
const info = getCategoryInfo('SI Prefixes');
const path = '/standards/nist-si-tenfold';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await localeParam(params);
  const copy = await getCategoryCopy(locale, info.slug);
  return {
    ...pageMetadata(locale, path, {
      title: copy?.seo.title ?? info.seo.title,
      description: copy?.seo.description ?? info.seo.description,
      type: 'article',
      noindex: locale !== 'en' && !copy,
    }),
    keywords: locale === 'en' ? info.seo.keywords : undefined,
  };
}

export default function SiTenfoldLayout({ children }: { children: ReactNode }) {
  return children;
}
